import Fastify, { type FastifyInstance, type FastifyReply } from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import websocket from "@fastify/websocket";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { WebSocket } from "ws";
import { nanoid } from "nanoid";
import {
  clientEventSchema,
  createSessionRequestSchema,
  joinSessionRequestSchema,
  profileAvatarUploadResponseSchema,
  profileCheckUsernameQuerySchema,
  profileCreateRequestSchema,
  profileUpdateRequestSchema,
  profileUsernameAvailabilitySchema,
  profileUsernameRequestSchema,
  SESSION_CHAT_EMOJI_MAX_CHARS,
  SESSION_CHAT_MESSAGE_MAX_CHARS,
  isEmojiStormTrigger,
  serverEventSchema,
  type SessionChatMessage,
  type SessionEmojiReaction,
  type SessionEmojiStorm,
  type ServerEvent
} from "../../shared/contracts";
import { icebreakerQuestionUploadDir, resolveIcebreakerStoredFile } from "./icebreakerUploads";
import {
  guessWhoSaidItQuestionUploadDir,
  resolveGuessWhoSaidItStoredFile
} from "./guessWhoSaidItUploads";
import { captionThisSessionUploadDir, resolveCaptionThisStoredFile } from "./captionThisUploads";
import { guessTheImageSessionUploadDir, resolveGuessTheImageStoredFile } from "./guessTheImageUploads";
import { SessionService, createSessionService } from "./sessionService";
import { ProfileService, createProfileService } from "./profileService";
import { profileUploadDir, resolveProfileStoredFile } from "./profileUploads";
import { createTriviaCategoryLoader } from "./triviaQuestionLoader";
import {
  appendSessionChatMessage,
  readSessionChatMessages
} from "./chatMessagesStore";

const HEARTBEAT_INTERVAL_MS = 20_000;
const DEAD_CONNECTION_MS = 45_000;
// Sessions whose last live WebSocket disconnected more than this long ago are
// closed automatically. Covers the case where everyone closes their tab
// without clicking the explicit "Leave" button.
const ABANDONED_SESSION_MS = 10 * 60 * 1000;
const ICEBREAKER_MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ICEBREAKER_IMAGE_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp"
};

type ConnectionContext = {
  sessionId: string;
  participantId: string;
  socket: WebSocket;
  lastSeenAt: number;
};

type LobbyConnectionMeta = {
  lastSeenAt: number;
};

export type BuildAppOptions = {
  sessionService?: SessionService;
  profileService?: ProfileService;
  serveStatic?: boolean;
};

export const buildApp = async (options: BuildAppOptions = {}): Promise<{
  app: FastifyInstance;
  sessionService: SessionService;
  profileService: ProfileService;
  connections: Map<string, ConnectionContext[]>;
}> => {
  const app = Fastify({ logger: true });
  const sessionService = options.sessionService ?? createSessionService();
  const profileService = options.profileService ?? createProfileService(sessionService.getDataDirectory());
  sessionService.setProfileService(profileService);
  await app.register(cors, { origin: true });
  await app.register(multipart, {
    limits: { fileSize: ICEBREAKER_MAX_UPLOAD_BYTES }
  });
  await app.register(websocket);

  const serveStatic = options.serveStatic ?? true;
  const webDistPath = process.env.WEB_DIST_PATH ?? path.resolve(process.cwd(), "../web/dist");
  if (serveStatic && existsSync(webDistPath)) {
    await app.register(fastifyStatic, {
      root: webDistPath,
      prefix: "/"
    });
  }

  const connections = new Map<string, ConnectionContext[]>();
  const lobbyConnections = new Map<WebSocket, LobbyConnectionMeta>();
  const lastConnectedAt = new Map<string, number>();
  const loadTriviaCategories = createTriviaCategoryLoader();

  const sendEvent = (socket: WebSocket, event: ServerEvent): void => {
    try {
      socket.send(JSON.stringify(event));
    } catch (error) {
      app.log.warn({ err: error }, "failed to send ws event");
    }
  };

  const broadcastState = (sessionId: string): void => {
    const targets = connections.get(sessionId) ?? [];
    if (targets.length === 0) {
      return;
    }
    try {
      sessionService.getState(sessionId);
    } catch (error) {
      app.log.warn({ err: error, sessionId }, "broadcastState: session missing");
      return;
    }
    targets.forEach((target) => {
      try {
        const payload: ServerEvent = {
          type: "session:state",
          payload: sessionService.getState(sessionId, target.participantId)
        };
        const parsed = serverEventSchema.safeParse(payload);
        if (!parsed.success) {
          app.log.error({ err: parsed.error, sessionId }, "broadcastState: payload failed schema");
          return;
        }
        target.socket.send(JSON.stringify(parsed.data));
      } catch (error) {
        app.log.warn({ err: error }, "broadcastState: failed to deliver to client");
      }
    });
  };
  sessionService.setStateUpdateListener((sessionId) => {
    broadcastState(sessionId);
  });

  const broadcastActiveSessions = (): void => {
    if (lobbyConnections.size === 0) {
      return;
    }
    const payload: ServerEvent = {
      type: "activeSessions:updated",
      payload: { sessions: sessionService.listActiveSessions() }
    };
    const parsed = serverEventSchema.safeParse(payload);
    if (!parsed.success) {
      app.log.error({ err: parsed.error }, "broadcastActiveSessions: payload failed schema");
      return;
    }
    const wire = JSON.stringify(parsed.data);
    for (const lobbySocket of lobbyConnections.keys()) {
      try {
        lobbySocket.send(wire);
      } catch (error) {
        app.log.warn({ err: error }, "broadcastActiveSessions: send failed");
      }
    }
  };

  const sendError = (socket: WebSocket, message: string): void => {
    sendEvent(socket, { type: "error", payload: { message } });
  };

  const getParticipantDisplayName = (sessionId: string, participantId: string): string => {
    const participant = sessionService
      .getState(sessionId)
      .participants.find((entry) => entry.id === participantId);
    if (!participant) {
      throw new Error("Participant is not in this session.");
    }
    return participant.displayName;
  };

  const sendChatHistory = async (socket: WebSocket, sessionId: string): Promise<void> => {
    const messages = await readSessionChatMessages(sessionService.getDataDirectory(), sessionId);
    sendEvent(socket, {
      type: "chat:history",
      payload: { sessionId, messages }
    });
  };

  const broadcastChatMessage = (sessionId: string, message: SessionChatMessage): void => {
    const targets = connections.get(sessionId) ?? [];
    const payload: ServerEvent = {
      type: "chat:message",
      payload: { sessionId, message }
    };
    for (const target of targets) {
      sendEvent(target.socket, payload);
    }
  };

  const broadcastEmojiReaction = (sessionId: string, reaction: SessionEmojiReaction): void => {
    const targets = connections.get(sessionId) ?? [];
    const payload: ServerEvent = {
      type: "chat:emojiReaction",
      payload: { sessionId, reaction }
    };
    for (const target of targets) {
      sendEvent(target.socket, payload);
    }
  };

  const broadcastEmojiStorm = (sessionId: string, storm: SessionEmojiStorm): void => {
    const targets = connections.get(sessionId) ?? [];
    const payload: ServerEvent = {
      type: "chat:emojiStorm",
      payload: { sessionId, storm }
    };
    for (const target of targets) {
      sendEvent(target.socket, payload);
    }
  };

  const removeConnection = (sessionId: string, predicate: (ctx: ConnectionContext) => boolean): void => {
    const current = connections.get(sessionId);
    if (!current) {
      return;
    }
    const next = current.filter((ctx) => !predicate(ctx));
    if (next.length === 0) {
      connections.delete(sessionId);
    } else {
      connections.set(sessionId, next);
    }
  };

  const broadcastSessionClosed = (
    sessionId: string,
    reason: "host_closed" | "empty"
  ): void => {
    const targets = connections.get(sessionId) ?? [];
    const wire = JSON.stringify({
      type: "session:closed",
      payload: { sessionId, reason }
    } satisfies ServerEvent);
    targets.forEach((target) => {
      try {
        target.socket.send(wire);
      } catch (error) {
        app.log.warn({ err: error }, "broadcastSessionClosed: send failed");
      }
      try {
        target.socket.close();
      } catch (error) {
        app.log.warn({ err: error }, "broadcastSessionClosed: close failed");
      }
    });
    connections.delete(sessionId);
    broadcastActiveSessions();
  };

  app.get("/api/health", async () => ({ ok: true }));

  app.post("/api/sessions", async (request, reply) => {
    const body = createSessionRequestSchema.parse(request.body);
    const created = await sessionService.createSession(body.displayName.trim(), body.sessionName?.trim());
    const state = sessionService.getState(created.sessionId);
    broadcastActiveSessions();
    return reply.send({
      ...created,
      state
    });
  });

  app.get("/api/active-sessions", async () => sessionService.listActiveSessions());
  app.get("/api/trivia/categories", async () => loadTriviaCategories());
  app.get("/api/scattergories/lists", async () => {
    const { getScattergoriesListSummaries } = await import("./scattergoriesCardLoader");
    return getScattergoriesListSummaries();
  });

  app.post("/api/sessions/join", async (request, reply) => {
    const body = joinSessionRequestSchema.parse(request.body);
    const joined = await sessionService.joinSession(body.joinCode, body.displayName.trim());
    const state = sessionService.getState(joined.sessionId);
    broadcastState(joined.sessionId);
    broadcastActiveSessions();
    return reply.send({
      ...joined,
      state
    });
  });

  app.get("/api/sessions/:sessionId", async (request, reply) => {
    const sessionId = (request.params as { sessionId: string }).sessionId;
    try {
      return reply.send(sessionService.getState(sessionId));
    } catch (error) {
      if (error instanceof Error && error.message === "Session not found.") {
        return reply.code(404).send({ message: "Session not found." });
      }
      throw error;
    }
  });

  app.get("/api/profiles/check-username", async (request) => {
    const query = profileCheckUsernameQuerySchema.parse(request.query ?? {});
    const available = profileService.isUsernameAvailable(query.username);
    return profileUsernameAvailabilitySchema.parse({ available });
  });

  app.post("/api/profiles", async (request, reply) => {
    const body = profileCreateRequestSchema.parse(request.body);
    const opened = await profileService.openProfile(
      body.username,
      {
        name: body.name,
        aboutMe: body.aboutMe,
        favorites: body.favorites,
        dreamJob: body.dreamJob,
        avatar: body.avatar
      }
    );
    return reply.send(opened.profile);
  });

  app.patch("/api/profiles/me", async (request, reply) => {
    const body = profileUpdateRequestSchema.parse(request.body);
    const updated = await profileService.updateProfile(
      body.username,
      {
        name: body.name,
        aboutMe: body.aboutMe,
        favorites: body.favorites,
        dreamJob: body.dreamJob,
        avatar: body.avatar
      }
    );
    sessionService.rebroadcastSessionsForProfile(updated.username);
    return reply.send(updated.profile);
  });

  app.post("/api/profiles/avatar", async (request, reply) => {
    let username = "";
    let fileBuffer: Buffer | null = null;
    let mimeType = "";
    try {
      const parts = request.parts();
      for await (const part of parts) {
        if (part.type === "file") {
          if (part.fieldname !== "file") {
            part.file.resume();
            continue;
          }
          mimeType = part.mimetype;
          fileBuffer = await part.toBuffer();
        } else if (part.type === "field" && part.fieldname === "username") {
          username = String(part.value ?? "").trim();
        }
      }
    } catch (error) {
      app.log.warn({ err: error }, "profile avatar upload parse failed");
      return reply.code(400).send({ message: "Invalid multipart body." });
    }
    const creds = profileUsernameRequestSchema.safeParse({ username });
    if (!creds.success || !fileBuffer?.length) {
      return reply.code(400).send({ message: "username and file are required." });
    }
    if (fileBuffer.length > ICEBREAKER_MAX_UPLOAD_BYTES) {
      return reply.code(413).send({ message: "File too large." });
    }
    const ext = ICEBREAKER_IMAGE_MIME[mimeType];
    if (!ext) {
      return reply.code(400).send({ message: "Only JPEG, PNG, GIF, or WebP images are allowed." });
    }
    let fileId = "";
    let canonicalUsername = "";
    try {
      canonicalUsername = profileService.ensureProfileExists(creds.data.username);
      const dir = profileUploadDir(sessionService.getDataDirectory(), canonicalUsername);
      await mkdir(dir, { recursive: true });
      fileId = `${nanoid(18)}${ext}`;
      await writeFile(path.join(dir, fileId), fileBuffer);
      await profileService.setUploadedAvatar(canonicalUsername, fileId);
      sessionService.rebroadcastSessionsForProfile(canonicalUsername);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload rejected.";
      return reply.code(400).send({ message });
    }
    return reply.send(
      profileAvatarUploadResponseSchema.parse({
        fileId,
        avatarUrl: `/api/profiles/avatar/${encodeURIComponent(canonicalUsername)}/${encodeURIComponent(fileId)}`
      })
    );
  });

  const sendProfileAvatarByUsername = async (usernameRaw: string, reply: FastifyReply) => {
    const username = decodeURIComponent(usernameRaw).trim().toLowerCase();
    const profile = profileService.getPublicProfileByUsername(username);
    if (!profile || profile.avatar.type !== "upload") {
      return reply.code(404).send({ message: "Not found." });
    }
    const fileId = profile.avatar.fileId ?? "";
    if (!fileId) {
      return reply.code(404).send({ message: "Not found." });
    }
    const abs = resolveProfileStoredFile(sessionService.getDataDirectory(), username, fileId);
    if (!abs) {
      return reply.code(404).send({ message: "Not found." });
    }
    const ext = path.extname(abs).toLowerCase();
    const contentType =
      ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".png"
          ? "image/png"
          : ext === ".gif"
            ? "image/gif"
            : ext === ".webp"
              ? "image/webp"
              : "application/octet-stream";
    reply.header("Content-Type", contentType);
    return reply.send(createReadStream(abs));
  };

  app.get("/api/profiles/avatar/:username", async (request, reply) => {
    return sendProfileAvatarByUsername((request.params as { username: string }).username, reply);
  });

  app.get("/api/profiles/avatar/:username/", async (request, reply) => {
    return sendProfileAvatarByUsername((request.params as { username: string }).username, reply);
  });

  app.get("/api/profiles/avatar/:username/:fileId", async (request, reply) => {
    const username = decodeURIComponent((request.params as { username: string }).username).trim().toLowerCase();
    const fileId = decodeURIComponent((request.params as { fileId: string }).fileId);
    const abs = resolveProfileStoredFile(sessionService.getDataDirectory(), username, fileId);
    if (!abs) {
      return reply.code(404).send({ message: "Not found." });
    }
    const ext = path.extname(abs).toLowerCase();
    const contentType =
      ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".png"
          ? "image/png"
          : ext === ".gif"
            ? "image/gif"
            : ext === ".webp"
              ? "image/webp"
              : "application/octet-stream";
    reply.header("Content-Type", contentType);
    return reply.send(createReadStream(abs));
  });

  app.get("/api/sessions/:sessionId/participants/:participantId/profile", async (request, reply) => {
    const { sessionId, participantId } = request.params as { sessionId: string; participantId: string };
    let username: string | null = null;
    try {
      username = sessionService.getParticipantProfileUsername(sessionId, participantId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Not found.";
      if (message === "Session not found.") {
        return reply.code(404).send({ message });
      }
      return reply.code(400).send({ message });
    }
    if (!username) {
      return reply.code(404).send({ message: "Profile not found." });
    }
    const profile = profileService.getPublicProfileByUsername(username);
    if (!profile) {
      return reply.code(404).send({ message: "Profile not found." });
    }
    return reply.send(profile);
  });

  app.post("/api/sessions/:sessionId/icebreaker/upload", async (request, reply) => {
    const sessionId = (request.params as { sessionId: string }).sessionId;
    let participantId = "";
    let fileBuffer: Buffer | null = null;
    let mimeType = "";
    try {
      const parts = request.parts();
      for await (const part of parts) {
        if (part.type === "file") {
          if (part.fieldname !== "file") {
            part.file.resume();
            continue;
          }
          mimeType = part.mimetype;
          fileBuffer = await part.toBuffer();
        } else if (part.type === "field" && part.fieldname === "participantId") {
          participantId = String(part.value ?? "").trim();
        }
      }
    } catch (error) {
      app.log.warn({ err: error }, "icebreaker upload parse failed");
      return reply.code(400).send({ message: "Invalid multipart body." });
    }
    if (!participantId || !fileBuffer?.length) {
      return reply.code(400).send({ message: "participantId and file are required." });
    }
    if (fileBuffer.length > ICEBREAKER_MAX_UPLOAD_BYTES) {
      return reply.code(413).send({ message: "File too large." });
    }
    const ext = ICEBREAKER_IMAGE_MIME[mimeType];
    if (!ext) {
      return reply.code(400).send({ message: "Only JPEG, PNG, GIF, or WebP images are allowed." });
    }
    let fileId: string;
    try {
      const { questionIndex } = sessionService.assertIcebreakerUploadAllowed(sessionId, participantId);
      const dataDir = sessionService.getDataDirectory();
      const dir = icebreakerQuestionUploadDir(dataDir, sessionId, questionIndex);
      await mkdir(dir, { recursive: true });
      fileId = `${nanoid(18)}${ext}`;
      await writeFile(path.join(dir, fileId), fileBuffer);
    } catch (error) {
      if (error instanceof Error && error.message === "Session not found.") {
        return reply.code(404).send({ message: "Session not found." });
      }
      const message = error instanceof Error ? error.message : "Upload rejected.";
      return reply.code(400).send({ message });
    }
    return reply.send({ fileId });
  });

  app.get("/api/sessions/:sessionId/icebreaker/file/:fileId", async (request, reply) => {
    const sessionId = (request.params as { sessionId: string }).sessionId;
    const fileId = decodeURIComponent((request.params as { fileId: string }).fileId);
    const abs = await resolveIcebreakerStoredFile(sessionService.getDataDirectory(), sessionId, fileId);
    if (!abs) {
      return reply.code(404).send({ message: "Not found." });
    }
    const ext = path.extname(abs).toLowerCase();
    const contentType =
      ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".png"
          ? "image/png"
          : ext === ".gif"
            ? "image/gif"
            : ext === ".webp"
              ? "image/webp"
              : "application/octet-stream";
    reply.header("Content-Type", contentType);
    return reply.send(createReadStream(abs));
  });

  app.post("/api/sessions/:sessionId/guess-who-said-it/upload", async (request, reply) => {
    const sessionId = (request.params as { sessionId: string }).sessionId;
    let participantId = "";
    let fileBuffer: Buffer | null = null;
    let mimeType = "";
    try {
      const parts = request.parts();
      for await (const part of parts) {
        if (part.type === "file") {
          if (part.fieldname !== "file") {
            part.file.resume();
            continue;
          }
          mimeType = part.mimetype;
          fileBuffer = await part.toBuffer();
        } else if (part.type === "field" && part.fieldname === "participantId") {
          participantId = String(part.value ?? "").trim();
        }
      }
    } catch (error) {
      app.log.warn({ err: error }, "guess-who-said-it upload parse failed");
      return reply.code(400).send({ message: "Invalid multipart body." });
    }
    if (!participantId || !fileBuffer?.length) {
      return reply.code(400).send({ message: "participantId and file are required." });
    }
    if (fileBuffer.length > ICEBREAKER_MAX_UPLOAD_BYTES) {
      return reply.code(413).send({ message: "File too large." });
    }
    const ext = ICEBREAKER_IMAGE_MIME[mimeType];
    if (!ext) {
      return reply.code(400).send({ message: "Only JPEG, PNG, GIF, or WebP images are allowed." });
    }
    let fileId: string;
    try {
      const { questionIndex } = sessionService.assertGuessWhoSaidItUploadAllowed(sessionId, participantId);
      const dataDir = sessionService.getDataDirectory();
      const dir = guessWhoSaidItQuestionUploadDir(dataDir, sessionId, questionIndex);
      await mkdir(dir, { recursive: true });
      fileId = `${nanoid(18)}${ext}`;
      await writeFile(path.join(dir, fileId), fileBuffer);
    } catch (error) {
      if (error instanceof Error && error.message === "Session not found.") {
        return reply.code(404).send({ message: "Session not found." });
      }
      const message = error instanceof Error ? error.message : "Upload rejected.";
      return reply.code(400).send({ message });
    }
    return reply.send({ fileId });
  });

  app.get("/api/sessions/:sessionId/guess-who-said-it/file/:fileId", async (request, reply) => {
    const sessionId = (request.params as { sessionId: string }).sessionId;
    const fileId = decodeURIComponent((request.params as { fileId: string }).fileId);
    const abs = await resolveGuessWhoSaidItStoredFile(sessionService.getDataDirectory(), sessionId, fileId);
    if (!abs) {
      return reply.code(404).send({ message: "Not found." });
    }
    const ext = path.extname(abs).toLowerCase();
    const contentType =
      ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".png"
          ? "image/png"
          : ext === ".gif"
            ? "image/gif"
            : ext === ".webp"
              ? "image/webp"
              : "application/octet-stream";
    reply.header("Content-Type", contentType);
    return reply.send(createReadStream(abs));
  });

  app.post("/api/sessions/:sessionId/guess-the-image/upload", async (request, reply) => {
    const sessionId = (request.params as { sessionId: string }).sessionId;
    let participantId = "";
    let fileBuffer: Buffer | null = null;
    let mimeType = "";
    try {
      const parts = request.parts();
      for await (const part of parts) {
        if (part.type === "file") {
          if (part.fieldname !== "file") {
            part.file.resume();
            continue;
          }
          mimeType = part.mimetype;
          fileBuffer = await part.toBuffer();
        } else if (part.type === "field" && part.fieldname === "participantId") {
          participantId = String(part.value ?? "").trim();
        }
      }
    } catch (error) {
      app.log.warn({ err: error }, "guess-the-image upload parse failed");
      return reply.code(400).send({ message: "Invalid multipart body." });
    }
    if (!participantId || !fileBuffer?.length) {
      return reply.code(400).send({ message: "participantId and file are required." });
    }
    if (fileBuffer.length > ICEBREAKER_MAX_UPLOAD_BYTES) {
      return reply.code(413).send({ message: "File too large." });
    }
    const ext = ICEBREAKER_IMAGE_MIME[mimeType];
    if (!ext) {
      return reply.code(400).send({ message: "Only JPEG, PNG, GIF, or WebP images are allowed." });
    }
    let fileId: string;
    try {
      sessionService.assertGuessTheImageUploadAllowed(sessionId, participantId);
      const dataDir = sessionService.getDataDirectory();
      const dir = guessTheImageSessionUploadDir(dataDir, sessionId);
      await mkdir(dir, { recursive: true });
      fileId = `${nanoid(18)}${ext}`;
      await writeFile(path.join(dir, fileId), fileBuffer);
    } catch (error) {
      if (error instanceof Error && error.message === "Session not found.") {
        return reply.code(404).send({ message: "Session not found." });
      }
      const message = error instanceof Error ? error.message : "Upload rejected.";
      return reply.code(400).send({ message });
    }
    return reply.send({ fileId });
  });

  app.get("/api/sessions/:sessionId/guess-the-image/file/:fileId", async (request, reply) => {
    const sessionId = (request.params as { sessionId: string }).sessionId;
    const fileId = decodeURIComponent((request.params as { fileId: string }).fileId);
    const abs = resolveGuessTheImageStoredFile(sessionService.getDataDirectory(), sessionId, fileId);
    if (!abs) {
      return reply.code(404).send({ message: "Not found." });
    }
    const ext = path.extname(abs).toLowerCase();
    const contentType =
      ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".png"
          ? "image/png"
          : ext === ".gif"
            ? "image/gif"
            : ext === ".webp"
              ? "image/webp"
              : "application/octet-stream";
    reply.header("Content-Type", contentType);
    return reply.send(createReadStream(abs));
  });

  app.post("/api/sessions/:sessionId/caption-this/upload", async (request, reply) => {
    const sessionId = (request.params as { sessionId: string }).sessionId;
    let participantId = "";
    let fileBuffer: Buffer | null = null;
    let mimeType = "";
    try {
      const parts = request.parts();
      for await (const part of parts) {
        if (part.type === "file") {
          if (part.fieldname !== "file") {
            part.file.resume();
            continue;
          }
          mimeType = part.mimetype;
          fileBuffer = await part.toBuffer();
        } else if (part.type === "field" && part.fieldname === "participantId") {
          participantId = String(part.value ?? "").trim();
        }
      }
    } catch (error) {
      app.log.warn({ err: error }, "caption-this upload parse failed");
      return reply.code(400).send({ message: "Invalid multipart body." });
    }
    if (!participantId || !fileBuffer?.length) {
      return reply.code(400).send({ message: "participantId and file are required." });
    }
    if (fileBuffer.length > ICEBREAKER_MAX_UPLOAD_BYTES) {
      return reply.code(413).send({ message: "File too large." });
    }
    const ext = ICEBREAKER_IMAGE_MIME[mimeType];
    if (!ext) {
      return reply.code(400).send({ message: "Only JPEG, PNG, GIF, or WebP images are allowed." });
    }
    let fileId: string;
    try {
      sessionService.assertCaptionThisUploadAllowed(sessionId, participantId);
      const dataDir = sessionService.getDataDirectory();
      const dir = captionThisSessionUploadDir(dataDir, sessionId);
      await mkdir(dir, { recursive: true });
      fileId = `${nanoid(18)}${ext}`;
      await writeFile(path.join(dir, fileId), fileBuffer);
    } catch (error) {
      if (error instanceof Error && error.message === "Session not found.") {
        return reply.code(404).send({ message: "Session not found." });
      }
      const message = error instanceof Error ? error.message : "Upload rejected.";
      return reply.code(400).send({ message });
    }
    return reply.send({ fileId });
  });

  app.get("/api/sessions/:sessionId/caption-this/file/:fileId", async (request, reply) => {
    const sessionId = (request.params as { sessionId: string }).sessionId;
    const fileId = decodeURIComponent((request.params as { fileId: string }).fileId);
    const abs = resolveCaptionThisStoredFile(sessionService.getDataDirectory(), sessionId, fileId);
    if (!abs) {
      return reply.code(404).send({ message: "Not found." });
    }
    const ext = path.extname(abs).toLowerCase();
    const contentType =
      ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".png"
          ? "image/png"
          : ext === ".gif"
            ? "image/gif"
            : ext === ".webp"
              ? "image/webp"
              : "application/octet-stream";
    reply.header("Content-Type", contentType);
    return reply.send(createReadStream(abs));
  });

  app.get("/ws", { websocket: true }, (connection) => {
    const socket = connection.socket;
    let context: ConnectionContext | null = null;

    socket.on("message", async (raw: Buffer) => {
      let parsedRaw: unknown;
      try {
        parsedRaw = JSON.parse(raw.toString());
      } catch {
        sendError(socket, "Invalid JSON payload.");
        return;
      }
      const parseResult = clientEventSchema.safeParse(parsedRaw);
      if (!parseResult.success) {
        sendError(socket, "Invalid event payload.");
        return;
      }
      const event = parseResult.data;

      try {
        if (event.type === "lobby:subscribe") {
          if (context) {
            sendError(socket, "Leave your current session before using the lobby feed.");
            return;
          }
          lobbyConnections.set(socket, { lastSeenAt: Date.now() });
          const snapshot: ServerEvent = {
            type: "activeSessions:updated",
            payload: { sessions: sessionService.listActiveSessions() }
          };
          const snapshotParsed = serverEventSchema.safeParse(snapshot);
          if (!snapshotParsed.success) {
            app.log.error({ err: snapshotParsed.error }, "lobby:subscribe: payload failed schema");
            sendError(socket, "Unable to load session list.");
            return;
          }
          try {
            socket.send(JSON.stringify(snapshotParsed.data));
          } catch (error) {
            app.log.warn({ err: error }, "lobby:subscribe: send failed");
          }
          return;
        }

        if (event.type === "session:hello") {
          lobbyConnections.delete(socket);
          const { sessionId, participantId } = event.payload;
          try {
            sessionService.getState(sessionId);
          } catch {
            sendError(socket, "Session not found.");
            socket.close();
            return;
          }

          removeConnection(sessionId, (ctx) => ctx.participantId === participantId);
          const newContext: ConnectionContext = {
            sessionId,
            participantId,
            socket,
            lastSeenAt: Date.now()
          };
          context = newContext;
          const sessionConnections = connections.get(sessionId) ?? [];
          sessionConnections.push(newContext);
          connections.set(sessionId, sessionConnections);
          lastConnectedAt.set(sessionId, Date.now());
          broadcastState(sessionId);
          await sendChatHistory(socket, sessionId);
          return;
        }

        if (event.type === "ping") {
          if (context) {
            context.lastSeenAt = Date.now();
          }
          const lobbyMeta = lobbyConnections.get(socket);
          if (lobbyMeta) {
            lobbyMeta.lastSeenAt = Date.now();
          }
          sendEvent(socket, { type: "pong", payload: { ts: event.payload.ts } });
          return;
        }

        if (!context) {
          sendError(socket, "Please authenticate session websocket first.");
          return;
        }

        context.lastSeenAt = Date.now();

        if (event.type === "session:linkProfile") {
          const username = profileService.ensureProfileExists(event.payload.username);
          await sessionService.linkParticipantProfile(context.sessionId, context.participantId, username);
          broadcastState(context.sessionId);
          return;
        }

        if (event.type === "chat:sendMessage") {
          const text = event.payload.text.trim();
          if (!text) {
            throw new Error("Message cannot be empty.");
          }
          if (text.length > SESSION_CHAT_MESSAGE_MAX_CHARS) {
            throw new Error(`Message must be ${SESSION_CHAT_MESSAGE_MAX_CHARS} characters or less.`);
          }
          if (isEmojiStormTrigger(text)) {
            broadcastEmojiStorm(context.sessionId, {
              sessionId: context.sessionId,
              participantId: context.participantId,
              displayName: getParticipantDisplayName(context.sessionId, context.participantId)
            });
            return;
          }
          const message: SessionChatMessage = {
            id: nanoid(12),
            sessionId: context.sessionId,
            participantId: context.participantId,
            displayName: getParticipantDisplayName(context.sessionId, context.participantId),
            text,
            createdAt: Date.now()
          };
          await appendSessionChatMessage(sessionService.getDataDirectory(), context.sessionId, message);
          broadcastChatMessage(context.sessionId, message);
          return;
        }

        if (event.type === "chat:sendReaction") {
          const emoji = event.payload.emoji.trim();
          if (!emoji) {
            throw new Error("Emoji is required.");
          }
          if (emoji.length > SESSION_CHAT_EMOJI_MAX_CHARS) {
            throw new Error(`Emoji must be ${SESSION_CHAT_EMOJI_MAX_CHARS} characters or less.`);
          }
          const reaction: SessionEmojiReaction = {
            id: nanoid(12),
            sessionId: context.sessionId,
            participantId: context.participantId,
            displayName: getParticipantDisplayName(context.sessionId, context.participantId),
            emoji,
            createdAt: Date.now()
          };
          broadcastEmojiReaction(context.sessionId, reaction);
          return;
        }

        if (event.type === "session:leave") {
          const { sessionId, participantId, socket: leavingSocket } = context;
          removeConnection(sessionId, (ctx) => ctx.socket === leavingSocket);
          context = null;
          const result = await sessionService.removeParticipant(sessionId, participantId);
          try {
            leavingSocket.close();
          } catch {
            // ignore
          }
          if (result.sessionDeleted) {
            broadcastSessionClosed(sessionId, "empty");
          } else {
            broadcastState(sessionId);
            broadcastActiveSessions();
          }
          return;
        }

        if (event.type === "session:setParticipantActive") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can change participant activity.");
          }
          await sessionService.setParticipantActive(
            context.sessionId,
            context.participantId,
            event.payload.participantId,
            event.payload.isActive
          );
          broadcastState(context.sessionId);
          return;
        }

        if (event.type === "session:beginScoreEdit") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can edit scores.");
          }
          await sessionService.beginScoreEdit(
            context.sessionId,
            context.participantId,
            event.payload.participantId
          );
          broadcastState(context.sessionId);
          return;
        }

        if (event.type === "session:cancelScoreEdit") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can edit scores.");
          }
          await sessionService.cancelScoreEdit(context.sessionId, context.participantId);
          broadcastState(context.sessionId);
          return;
        }

        if (event.type === "session:setScore") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can edit scores.");
          }
          await sessionService.setParticipantScore(
            context.sessionId,
            context.participantId,
            event.payload.participantId,
            event.payload.score
          );
          broadcastState(context.sessionId);
          return;
        }

        if (event.type === "session:boot") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can remove a player from the session.");
          }
          const targetId = event.payload.participantId;
          if (targetId === context.participantId) {
            throw new Error("You cannot remove yourself from the session.");
          }
          if (sessionService.isHost(context.sessionId, targetId)) {
            throw new Error("Cannot remove the host from the session.");
          }
          const bootPayload: ServerEvent = {
            type: "session:closed",
            payload: { sessionId: context.sessionId, reason: "booted" }
          };
          const bootedWire = JSON.stringify(bootPayload);
          const sessionConnections = connections.get(context.sessionId) ?? [];
          for (const ctx of sessionConnections) {
            if (ctx.participantId !== targetId) {
              continue;
            }
            try {
              ctx.socket.send(bootedWire);
            } catch (error) {
              app.log.warn({ err: error }, "session:boot: notify failed");
            }
            try {
              ctx.socket.close();
            } catch {
              // ignore
            }
          }
          removeConnection(context.sessionId, (ctx) => ctx.participantId === targetId);
          const result = await sessionService.removeParticipant(context.sessionId, targetId);
          if (result.sessionDeleted) {
            broadcastSessionClosed(context.sessionId, "empty");
          } else {
            broadcastState(context.sessionId);
            broadcastActiveSessions();
          }
          return;
        }

        if (event.type === "session:close") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can close the session.");
          }
          const sessionId = context.sessionId;
          await sessionService.closeSession(sessionId, context.participantId);
          context = null;
          broadcastSessionClosed(sessionId, "host_closed");
          return;
        }

        if (event.type === "game:end") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can end the game.");
          }
          await sessionService.endActiveGame(context.sessionId, context.participantId);
          broadcastState(context.sessionId);
          return;
        }

        if (event.type === "game:start") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can start a game.");
          }
          await sessionService.startGame(
            context.sessionId,
            event.payload.game,
            event.payload.options ?? {}
          );
        } else if (event.type === "queue:add") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can edit the session queue.");
          }
          await sessionService.addToGameQueue(
            context.sessionId,
            context.participantId,
            event.payload.game,
            event.payload.options ?? {}
          );
        } else if (event.type === "queue:remove") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can edit the session queue.");
          }
          await sessionService.removeFromGameQueue(
            context.sessionId,
            context.participantId,
            event.payload.queueItemId
          );
        } else if (event.type === "queue:start") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can start the session queue.");
          }
          await sessionService.startGameQueue(context.sessionId, context.participantId);
        } else if (event.type === "queue:next") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can advance the session queue.");
          }
          await sessionService.advanceGameQueue(context.sessionId, context.participantId);
        } else if (event.type === "lobby:setGamePreference") {
          await sessionService.setLobbyGamePreference(
            context.sessionId,
            context.participantId,
            event.payload.game
          );
        } else if (event.type === "hangman:setWord") {
          await sessionService.setHangmanWord(context.sessionId, context.participantId, event.payload.word);
        } else if (event.type === "hangman:guessLetter") {
          await sessionService.guessHangmanLetter(context.sessionId, context.participantId, event.payload.letter);
        } else if (event.type === "hangman:solveOpen") {
          await sessionService.openHangmanSolve(context.sessionId, context.participantId);
        } else if (event.type === "hangman:solveCancel") {
          await sessionService.cancelHangmanSolve(context.sessionId, context.participantId);
        } else if (event.type === "hangman:solve") {
          await sessionService.solveHangman(context.sessionId, context.participantId, event.payload.guess);
        } else if (event.type === "hangman:setTurn") {
          await sessionService.setHangmanTurn(
            context.sessionId,
            context.participantId,
            event.payload.participantId
          );
        } else if (event.type === "session:reorderParticipants") {
          await sessionService.reorderParticipants(
            context.sessionId,
            context.participantId,
            event.payload.participantIds
          );
        } else if (event.type === "truths:submit") {
          await sessionService.submitTwoTruths(
            context.sessionId,
            context.participantId,
            event.payload.statements,
            event.payload.lieIndex
          );
        } else if (event.type === "truths:beginVoting") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can begin voting.");
          }
          await sessionService.beginVoting(context.sessionId, event.payload.presenterId);
        } else if (event.type === "truths:vote") {
          await sessionService.voteLie(context.sessionId, context.participantId, event.payload.lieIndex);
        } else if (event.type === "truths:reveal") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can reveal answers.");
          }
          await sessionService.revealTwoTruths(context.sessionId);
        } else if (event.type === "trivia:start") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can start trivia.");
          }
          await sessionService.startTrivia(context.sessionId, context.participantId, event.payload);
        } else if (event.type === "trivia:answer") {
          await sessionService.submitTriviaAnswer(context.sessionId, context.participantId, event.payload.answer);
        } else if (event.type === "trivia:closeQuestion") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can close a question.");
          }
          await sessionService.closeTriviaQuestion(context.sessionId, context.participantId);
        } else if (event.type === "trivia:nextQuestion") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can move to the next question.");
          }
          await sessionService.nextTriviaQuestion(context.sessionId, context.participantId);
        } else if (event.type === "trivia:usePowerUp") {
          await sessionService.useTriviaPowerUp(context.sessionId, context.participantId, event.payload);
        } else if (event.type === "wouldYouRather:answer") {
          await sessionService.submitWouldYouRatherAnswer(
            context.sessionId,
            context.participantId,
            event.payload.choice
          );
        } else if (event.type === "wouldYouRather:submitPrompt") {
          await sessionService.submitWouldYouRatherPrompt(
            context.sessionId,
            context.participantId,
            event.payload.optionA,
            event.payload.optionB
          );
        } else if (event.type === "wouldYouRather:reviewSubmission") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can review submissions.");
          }
          await sessionService.reviewWouldYouRatherSubmission(
            context.sessionId,
            context.participantId,
            event.payload.submissionId,
            event.payload.decision
          );
        } else if (event.type === "wouldYouRather:nextPrompt") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can move to the next prompt.");
          }
          await sessionService.nextWouldYouRatherPrompt(context.sessionId, context.participantId);
        } else if (event.type === "wouldYouRather:startSubmittedRound") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only host can start submitted prompts.");
          }
          await sessionService.startWouldYouRatherSubmittedRound(context.sessionId, context.participantId);
        } else if (event.type === "icebreaker:startRound") {
          await sessionService.startIcebreakerRound(
            context.sessionId,
            context.participantId,
            event.payload.totalQuestions
          );
        } else if (event.type === "icebreaker:beginPromptGathering") {
          await sessionService.beginIcebreakerPromptGathering(
            context.sessionId,
            context.participantId,
            event.payload.promptsPerParticipant
          );
        } else if (event.type === "icebreaker:submitPrompts") {
          await sessionService.submitIcebreakerPrompts(
            context.sessionId,
            context.participantId,
            event.payload.texts
          );
        } else if (event.type === "icebreaker:startCustomRound") {
          await sessionService.startIcebreakerCustomRound(context.sessionId, context.participantId);
        } else if (event.type === "icebreaker:returnToSetup") {
          await sessionService.resetIcebreakerToIdle(context.sessionId, context.participantId);
        } else if (event.type === "icebreaker:submit") {
          await sessionService.submitIcebreakerAnswer(context.sessionId, context.participantId, event.payload);
        } else if (event.type === "icebreaker:beginReveals") {
          await sessionService.beginIcebreakerReveals(context.sessionId, context.participantId);
        } else if (event.type === "icebreaker:reveal") {
          await sessionService.revealIcebreakerParticipant(
            context.sessionId,
            context.participantId,
            event.payload.participantId
          );
        } else if (event.type === "icebreaker:nextQuestion") {
          await sessionService.nextIcebreakerQuestion(context.sessionId, context.participantId);
        } else if (event.type === "guessWhoSaidIt:startRound") {
          await sessionService.startGuessWhoSaidItRound(
            context.sessionId,
            context.participantId,
            event.payload.totalQuestions
          );
        } else if (event.type === "guessWhoSaidIt:submitAnswer") {
          await sessionService.submitGuessWhoSaidItAnswer(
            context.sessionId,
            context.participantId,
            event.payload
          );
        } else if (event.type === "guessWhoSaidIt:beginVoting") {
          await sessionService.beginGuessWhoSaidItVoting(context.sessionId, context.participantId);
        } else if (event.type === "guessWhoSaidIt:setVotes") {
          await sessionService.setGuessWhoSaidItVotes(
            context.sessionId,
            context.participantId,
            event.payload.votes
          );
        } else if (event.type === "guessWhoSaidIt:advancePrompt") {
          await sessionService.advanceGuessWhoPrompt(context.sessionId, context.participantId);
        } else if (event.type === "guessWhoSaidIt:returnToSetup") {
          await sessionService.resetGuessWhoSaidItToIdle(context.sessionId, context.participantId);
        } else if (event.type === "guessImage:configure") {
          const d = event.payload.descriptions;
          await sessionService.configureGuessTheImage(context.sessionId, context.participantId, {
            imageFileId: event.payload.imageFileId,
            descriptions: [d[0]!, d[1]!, d[2]!, d[3]!],
            correctIndex: event.payload.correctIndex,
            revealDurationMs: event.payload.revealDurationMs
          });
        } else if (event.type === "guessImage:startRound") {
          await sessionService.startGuessTheImageRound(context.sessionId, context.participantId);
        } else if (event.type === "guessImage:setRoundPresenter") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can choose whose image to use.");
          }
          await sessionService.setGuessTheImageRoundPresenter(
            context.sessionId,
            context.participantId,
            event.payload.participantId
          );
        } else if (event.type === "guessImage:setSetupParticipant") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can choose the setup player.");
          }
          await sessionService.setGuessTheImageSetupParticipant(
            context.sessionId,
            context.participantId,
            event.payload.participantId
          );
        } else if (event.type === "guessImage:backToSetup") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can return to setup.");
          }
          await sessionService.returnGuessTheImageToSetup(context.sessionId, context.participantId);
        } else if (event.type === "guessImage:beginNextRoundSelection") {
          if (!sessionService.isHost(context.sessionId, context.participantId)) {
            throw new Error("Only the host can choose the next image.");
          }
          await sessionService.beginGuessTheImageNextRoundSelection(context.sessionId, context.participantId);
        } else if (event.type === "guessImage:lock") {
          await sessionService.lockGuessTheImageAnswer(
            context.sessionId,
            context.participantId,
            event.payload.choiceIndex
          );
        } else if (event.type === "twentyQuestions:setItem") {
          await sessionService.setTwentyQuestionsItem(
            context.sessionId,
            context.participantId,
            event.payload.text
          );
        } else if (event.type === "twentyQuestions:questionDraft") {
          await sessionService.setTwentyQuestionsQuestionDraft(
            context.sessionId,
            context.participantId,
            event.payload.text
          );
        } else if (event.type === "twentyQuestions:submitQuestion") {
          await sessionService.submitTwentyQuestionsQuestion(
            context.sessionId,
            context.participantId,
            event.payload.text
          );
        } else if (event.type === "twentyQuestions:answer") {
          await sessionService.answerTwentyQuestions(
            context.sessionId,
            context.participantId,
            event.payload.questionId,
            event.payload.answer
          );
        } else if (event.type === "twentyQuestions:teamSolved") {
          await sessionService.twentyQuestionsTeamSolved(context.sessionId, context.participantId);
        } else if (event.type === "captionThis:setImageProvider") {
          await sessionService.captionThisSetImageProvider(
            context.sessionId,
            context.participantId,
            event.payload.participantId
          );
        } else if (event.type === "captionThis:submitImage") {
          await sessionService.captionThisSubmitImage(
            context.sessionId,
            context.participantId,
            event.payload.imageFileId
          );
        } else if (event.type === "captionThis:submitCaption") {
          await sessionService.captionThisSubmitCaption(
            context.sessionId,
            context.participantId,
            event.payload.text
          );
        } else if (event.type === "captionThis:beginVoting") {
          await sessionService.captionThisBeginVoting(context.sessionId, context.participantId);
        } else if (event.type === "captionThis:vote") {
          await sessionService.captionThisVote(
            context.sessionId,
            context.participantId,
            event.payload.entryId
          );
        } else if (event.type === "captionThis:beginNextRound") {
          await sessionService.captionThisBeginNextRound(
            context.sessionId,
            context.participantId,
            event.payload.imageProviderId
          );
        } else if (event.type === "applesToApples:submitCard") {
          await sessionService.applesToApplesSubmitCard(
            context.sessionId,
            context.participantId,
            event.payload.cardId
          );
        } else if (event.type === "applesToApples:judgePick") {
          await sessionService.applesToApplesJudgePick(
            context.sessionId,
            context.participantId,
            event.payload.entryId
          );
        } else if (event.type === "applesToApples:setAside") {
          await sessionService.applesToApplesSetAside(
            context.sessionId,
            context.participantId,
            event.payload.entryId
          );
        } else if (event.type === "applesToApples:restore") {
          await sessionService.applesToApplesRestore(
            context.sessionId,
            context.participantId,
            event.payload.entryId
          );
        } else if (event.type === "applesToApples:beginNextRound") {
          await sessionService.applesToApplesBeginNextRound(context.sessionId, context.participantId);
        } else if (event.type === "uno:playCard") {
          await sessionService.unoPlayCard(
            context.sessionId,
            context.participantId,
            event.payload.cardId,
            event.payload.chosenColor
          );
        } else if (event.type === "uno:draw") {
          await sessionService.unoDraw(context.sessionId, context.participantId);
        } else if (event.type === "uno:passAfterDraw") {
          await sessionService.unoPassAfterDraw(context.sessionId, context.participantId);
        } else if (event.type === "uno:declareUno") {
          await sessionService.unoDeclareUno(context.sessionId, context.participantId);
        } else if (event.type === "uno:catchPlayer") {
          await sessionService.unoCatchPlayer(
            context.sessionId,
            context.participantId,
            event.payload.targetParticipantId
          );
        } else if (event.type === "bs:playCards") {
          await sessionService.bsPlayCards(
            context.sessionId,
            context.participantId,
            event.payload.cardIds
          );
        } else if (event.type === "bs:believe") {
          await sessionService.bsBelieve(context.sessionId, context.participantId);
        } else if (event.type === "bs:callBS") {
          await sessionService.bsCallBS(context.sessionId, context.participantId);
        } else if (event.type === "bs:resolveChallenge") {
          await sessionService.bsResolveChallenge(
            context.sessionId,
            context.participantId,
            event.payload.truth
          );
        } else if (event.type === "madlibs:submitWord") {
          await sessionService.madlibsSubmitWord(
            context.sessionId,
            context.participantId,
            event.payload.word
          );
        } else if (event.type === "madlibs:passRead") {
          await sessionService.madlibsPassRead(context.sessionId, context.participantId);
        } else if (event.type === "madlibs:nextRound") {
          await sessionService.madlibsNextRound(context.sessionId, context.participantId);
        } else if (event.type === "storyBuilder:submitSentence") {
          await sessionService.storyBuilderSubmitSentence(
            context.sessionId,
            context.participantId,
            event.payload.sentence
          );
        } else if (event.type === "storyBuilder:complete") {
          await sessionService.storyBuilderComplete(context.sessionId, context.participantId);
        } else if (event.type === "storyBuilder:newStory") {
          await sessionService.storyBuilderNewStory(context.sessionId, context.participantId);
        } else if (event.type === "memory:flipCard") {
          await sessionService.memoryFlipCard(
            context.sessionId,
            context.participantId,
            event.payload.cardId
          );
        } else if (event.type === "wordle:startRound") {
          await sessionService.wordleStartRound(context.sessionId, context.participantId);
        } else if (event.type === "wordle:submitGuess") {
          await sessionService.wordleSubmitGuess(
            context.sessionId,
            context.participantId,
            event.payload.guess
          );
        } else if (event.type === "typeRace:startRound") {
          await sessionService.typeRaceStartRound(context.sessionId, context.participantId);
        } else if (event.type === "typeRace:finish") {
          await sessionService.typeRaceFinish(
            context.sessionId,
            context.participantId,
            event.payload.text
          );
        } else if (event.type === "typeRace:endRace") {
          await sessionService.typeRaceEndRace(context.sessionId, context.participantId);
        } else if (event.type === "codenames:setRoster") {
          await sessionService.codenamesSetRoster(
            context.sessionId,
            context.participantId,
            event.payload.redIds,
            event.payload.blueIds,
            event.payload.redCodeMasterId,
            event.payload.blueCodeMasterId
          );
        } else if (event.type === "codenames:beginPlay") {
          await sessionService.codenamesBeginPlay(context.sessionId, context.participantId);
        } else if (event.type === "codenames:giveClue") {
          await sessionService.codenamesGiveClue(
            context.sessionId,
            context.participantId,
            event.payload.word,
            event.payload.count
          );
        } else if (event.type === "codenames:select") {
          await sessionService.codenamesSelect(
            context.sessionId,
            context.participantId,
            event.payload.cardId
          );
        } else if (event.type === "codenames:guess") {
          await sessionService.codenamesGuess(context.sessionId, context.participantId, event.payload.cardId);
        } else if (event.type === "codenames:endTurn") {
          await sessionService.codenamesEndTurn(context.sessionId, context.participantId);
        } else if (event.type === "codenames:newBoard") {
          await sessionService.codenamesNewBoard(context.sessionId, context.participantId);
        } else if (event.type === "clue:claim") {
          await sessionService.clueClaim(context.sessionId, context.participantId, event.payload.suspectId);
        } else if (event.type === "clue:deal") {
          await sessionService.clueDeal(context.sessionId, context.participantId);
        } else if (event.type === "clue:roll") {
          await sessionService.clueRoll(context.sessionId, context.participantId);
        } else if (event.type === "clue:move") {
          await sessionService.clueMove(context.sessionId, context.participantId, event.payload.location);
        } else if (event.type === "clue:passage") {
          await sessionService.cluePassage(context.sessionId, context.participantId);
        } else if (event.type === "clue:suggest") {
          await sessionService.clueSuggest(
            context.sessionId,
            context.participantId,
            event.payload.suspectId,
            event.payload.weaponId
          );
        } else if (event.type === "clue:show") {
          await sessionService.clueShow(context.sessionId, context.participantId, event.payload.cardId);
        } else if (event.type === "clue:accuse") {
          await sessionService.clueAccuse(
            context.sessionId,
            context.participantId,
            event.payload.suspectId,
            event.payload.weaponId,
            event.payload.roomId
          );
        } else if (event.type === "clue:note") {
          await sessionService.clueNote(
            context.sessionId,
            context.participantId,
            event.payload.cardId,
            event.payload.checked
          );
        } else if (event.type === "clue:endTurn") {
          await sessionService.clueEndTurn(context.sessionId, context.participantId);
        } else if (event.type === "monopolyDeal:setWager") {
          await sessionService.monopolyDealSetWager(
            context.sessionId,
            context.participantId,
            event.payload.amount
          );
        } else if (event.type === "monopolyDeal:startAfterWagers") {
          await sessionService.monopolyDealStartAfterWagers(context.sessionId, context.participantId);
        } else if (event.type === "monopolyDeal:bankCard") {
          await sessionService.monopolyDealBankCard(
            context.sessionId,
            context.participantId,
            event.payload.cardId
          );
        } else if (event.type === "monopolyDeal:undoBank") {
          await sessionService.monopolyDealUndoBank(context.sessionId, context.participantId);
        } else if (event.type === "monopolyDeal:layProperty") {
          await sessionService.monopolyDealLayProperty(
            context.sessionId,
            context.participantId,
            event.payload.cardId,
            event.payload.color
          );
        } else if (event.type === "monopolyDeal:playAction") {
          await sessionService.monopolyDealPlayAction(
            context.sessionId,
            context.participantId,
            event.payload.cardId,
            {
              doubleRentCardId: event.payload.doubleRentCardId,
              targetId: event.payload.targetId,
              rentColor: event.payload.rentColor,
              propertyColor: event.payload.propertyColor
            }
          );
        } else if (event.type === "monopolyDeal:flipWild") {
          await sessionService.monopolyDealFlipWild(
            context.sessionId,
            context.participantId,
            event.payload.instanceId,
            event.payload.propertyColor,
            event.payload.newColor
          );
        } else if (event.type === "monopolyDeal:moveWild") {
          await sessionService.monopolyDealMoveWild(
            context.sessionId,
            context.participantId,
            event.payload.instanceId,
            event.payload.fromColor,
            event.payload.toColor
          );
        } else if (event.type === "monopolyDeal:respondJustSayNo") {
          await sessionService.monopolyDealRespondJustSayNo(
            context.sessionId,
            context.participantId,
            event.payload.useCardId
          );
        } else if (event.type === "monopolyDeal:extendJustSayNo") {
          await sessionService.monopolyDealExtendJustSayNo(context.sessionId, context.participantId);
        } else if (event.type === "monopolyDeal:expireJustSayNo") {
          await sessionService.monopolyDealExpireJustSayNo(context.sessionId, context.participantId);
        } else if (event.type === "monopolyDeal:submitPayment") {
          await sessionService.monopolyDealSubmitPayment(
            context.sessionId,
            context.participantId,
            event.payload.cards
          );
        } else if (event.type === "monopolyDeal:selectTarget") {
          await sessionService.monopolyDealSelectTarget(
            context.sessionId,
            context.participantId,
            event.payload
          );
        } else if (event.type === "monopolyDeal:cancelResolution") {
          await sessionService.monopolyDealCancelResolution(context.sessionId, context.participantId);
        } else if (event.type === "monopolyDeal:discard") {
          await sessionService.monopolyDealDiscard(
            context.sessionId,
            context.participantId,
            event.payload.cardIds
          );
        } else if (event.type === "monopolyDeal:endTurn") {
          await sessionService.monopolyDealEndTurn(context.sessionId, context.participantId);
        } else if (event.type === "monopolyDeal:forceEndTurn") {
          await sessionService.monopolyDealForceEndTurn(context.sessionId, context.participantId);
        } else if (event.type === "splendor:takeDifferentGems") {
          await sessionService.splendorTakeDifferentGems(
            context.sessionId,
            context.participantId,
            event.payload.colors
          );
        } else if (event.type === "splendor:takeSameGems") {
          await sessionService.splendorTakeSameGems(
            context.sessionId,
            context.participantId,
            event.payload.color
          );
        } else if (event.type === "splendor:reserveCard") {
          await sessionService.splendorReserveCard(
            context.sessionId,
            context.participantId,
            event.payload.source,
            event.payload.tier,
            event.payload.cardId
          );
        } else if (event.type === "splendor:buyCard") {
          await sessionService.splendorBuyCard(
            context.sessionId,
            context.participantId,
            event.payload.source,
            event.payload.cardId,
            event.payload.tier,
            event.payload.payment
          );
        } else if (event.type === "splendor:returnTokens") {
          await sessionService.splendorReturnTokens(
            context.sessionId,
            context.participantId,
            event.payload.tokens
          );
        } else if (event.type === "splendor:chooseNoble") {
          await sessionService.splendorChooseNoble(
            context.sessionId,
            context.participantId,
            event.payload.nobleId
          );
        } else if (event.type === "friendlyFeud:setTeams") {
          await sessionService.friendlyFeudSetTeams(
            context.sessionId,
            context.participantId,
            event.payload.teamAIds,
            event.payload.teamBIds
          );
        } else if (event.type === "friendlyFeud:beginPlay") {
          await sessionService.friendlyFeudBeginPlay(context.sessionId, context.participantId);
        } else if (event.type === "friendlyFeud:buzz") {
          await sessionService.friendlyFeudBuzz(context.sessionId, context.participantId);
        } else if (event.type === "friendlyFeud:submitGuess") {
          await sessionService.friendlyFeudSubmitGuess(
            context.sessionId,
            context.participantId,
            event.payload.guess
          );
        } else if (event.type === "friendlyFeud:continue") {
          await sessionService.friendlyFeudContinue(context.sessionId, context.participantId);
        } else if (event.type === "badAdvice:submitAdvice") {
          await sessionService.badAdviceSubmitAdvice(
            context.sessionId,
            context.participantId,
            event.payload.text
          );
        } else if (event.type === "badAdvice:beginVoting") {
          await sessionService.badAdviceBeginVoting(context.sessionId, context.participantId);
        } else if (event.type === "badAdvice:vote") {
          await sessionService.badAdviceVote(
            context.sessionId,
            context.participantId,
            event.payload.entryId
          );
        } else if (event.type === "badAdvice:beginNextRound") {
          await sessionService.badAdviceBeginNextRound(context.sessionId, context.participantId);
        } else if (event.type === "wheelOfFortune:setPuzzles") {
          await sessionService.wheelOfFortuneSetPuzzles(
            context.sessionId,
            context.participantId,
            event.payload.puzzles
          );
        } else if (event.type === "wheelOfFortune:spin") {
          await sessionService.wheelOfFortuneSpin(context.sessionId, context.participantId);
        } else if (event.type === "wheelOfFortune:callConsonant") {
          await sessionService.wheelOfFortuneCallConsonant(
            context.sessionId,
            context.participantId,
            event.payload.letter
          );
        } else if (event.type === "wheelOfFortune:buyVowel") {
          await sessionService.wheelOfFortuneBuyVowel(
            context.sessionId,
            context.participantId,
            event.payload.letter
          );
        } else if (event.type === "wheelOfFortune:solve") {
          await sessionService.wheelOfFortuneSolve(
            context.sessionId,
            context.participantId,
            event.payload.guess
          );
        } else if (event.type === "wheelOfFortune:useFreeSpin") {
          await sessionService.wheelOfFortuneUseFreeSpin(
            context.sessionId,
            context.participantId,
            event.payload.use
          );
        } else if (event.type === "wheelOfFortune:bonusPickLetters") {
          await sessionService.wheelOfFortuneBonusPickLetters(
            context.sessionId,
            context.participantId,
            event.payload.consonants,
            event.payload.vowel
          );
        } else if (event.type === "wheelOfFortune:bonusSolve") {
          await sessionService.wheelOfFortuneBonusSolve(
            context.sessionId,
            context.participantId,
            event.payload.guess
          );
        } else if (event.type === "wheelOfFortune:continue") {
          await sessionService.wheelOfFortuneContinue(context.sessionId, context.participantId);
        } else if (event.type === "trivialPursuit:roll") {
          await sessionService.trivialPursuitRoll(context.sessionId, context.participantId);
        } else if (event.type === "trivialPursuit:move") {
          await sessionService.trivialPursuitMove(
            context.sessionId,
            context.participantId,
            event.payload.spaceId
          );
        } else if (event.type === "trivialPursuit:showQuestion") {
          await sessionService.trivialPursuitShowQuestion(context.sessionId, context.participantId);
        } else if (event.type === "trivialPursuit:requestChoices") {
          await sessionService.trivialPursuitRequestChoices(context.sessionId, context.participantId);
        } else if (event.type === "trivialPursuit:startClock") {
          await sessionService.trivialPursuitStartClock(context.sessionId, context.participantId);
        } else if (event.type === "trivialPursuit:reveal") {
          await sessionService.trivialPursuitReveal(context.sessionId, context.participantId);
        } else if (event.type === "trivialPursuit:judge") {
          await sessionService.trivialPursuitJudge(
            context.sessionId,
            context.participantId,
            event.payload.correct
          );
        } else if (event.type === "trivialPursuit:chooseFinalCategory") {
          await sessionService.trivialPursuitChooseFinalCategory(
            context.sessionId,
            context.participantId,
            event.payload.category
          );
        } else if (event.type === "trivialPursuit:retryQuestion") {
          await sessionService.trivialPursuitRetryQuestion(context.sessionId, context.participantId);
        } else if (event.type === "trivialPursuit:relaxExactCenterRoll") {
          await sessionService.trivialPursuitRelaxExactCenterRoll(
            context.sessionId,
            context.participantId
          );
        } else if (event.type === "pictionary:setTeams") {
          await sessionService.pictionarySetTeams(
            context.sessionId,
            context.participantId,
            event.payload.teamAIds,
            event.payload.teamBIds
          );
        } else if (event.type === "pictionary:beginPlay") {
          await sessionService.pictionaryBeginPlay(context.sessionId, context.participantId);
        } else if (event.type === "pictionary:appendStroke") {
          await sessionService.pictionaryAppendStroke(
            context.sessionId,
            context.participantId,
            event.payload
          );
        } else if (event.type === "pictionary:clearCanvas") {
          await sessionService.pictionaryClearCanvas(context.sessionId, context.participantId);
        } else if (event.type === "pictionary:teamGuessed") {
          await sessionService.pictionaryTeamGuessed(context.sessionId, context.participantId);
        } else if (event.type === "pictionary:hostSkipRound") {
          await sessionService.pictionaryHostSkipRound(context.sessionId, context.participantId);
        } else if (event.type === "catchPhrase:setTeams") {
          await sessionService.catchPhraseSetTeams(
            context.sessionId,
            context.participantId,
            event.payload.teamAIds,
            event.payload.teamBIds
          );
        } else if (event.type === "catchPhrase:beginPlay") {
          await sessionService.catchPhraseBeginPlay(context.sessionId, context.participantId);
        } else if (event.type === "catchPhrase:startRound") {
          await sessionService.catchPhraseStartRound(context.sessionId, context.participantId);
        } else if (event.type === "catchPhrase:guessed") {
          await sessionService.catchPhraseGuessed(context.sessionId, context.participantId);
        } else if (event.type === "catchPhrase:skipClue") {
          await sessionService.catchPhraseSkipClue(context.sessionId, context.participantId);
        } else if (event.type === "taboo:setTeams") {
          await sessionService.tabooSetTeams(
            context.sessionId,
            context.participantId,
            event.payload.teamAIds,
            event.payload.teamBIds
          );
        } else if (event.type === "taboo:beginPlay") {
          await sessionService.tabooBeginPlay(context.sessionId, context.participantId);
        } else if (event.type === "taboo:startTurn") {
          await sessionService.tabooStartTurn(context.sessionId, context.participantId);
        } else if (event.type === "taboo:guessed") {
          await sessionService.tabooGuessed(context.sessionId, context.participantId);
        } else if (event.type === "taboo:skip") {
          await sessionService.tabooSkip(context.sessionId, context.participantId);
        } else if (event.type === "taboo:buzz") {
          await sessionService.tabooBuzz(context.sessionId, context.participantId);
        } else if (event.type === "yahtzee:toggleHold") {
          await sessionService.yahtzeeToggleHold(
            context.sessionId,
            context.participantId,
            event.payload.dieIndex
          );
        } else if (event.type === "yahtzee:roll") {
          await sessionService.yahtzeeRoll(context.sessionId, context.participantId);
        } else if (event.type === "yahtzee:setPendingCategory") {
          await sessionService.yahtzeeSetPendingCategory(
            context.sessionId,
            context.participantId,
            event.payload.category
          );
        } else if (event.type === "yahtzee:passTurn") {
          await sessionService.yahtzeePassTurn(context.sessionId, context.participantId);
        } else if (event.type === "scattergories:selectList") {
          await sessionService.scattergoriesSelectList(
            context.sessionId,
            context.participantId,
            event.payload.listId
          );
        } else if (event.type === "scattergories:randomList") {
          await sessionService.scattergoriesRandomList(context.sessionId, context.participantId);
        } else if (event.type === "scattergories:drawLetter") {
          await sessionService.scattergoriesDrawLetter(context.sessionId, context.participantId);
        } else if (event.type === "scattergories:setDuration") {
          await sessionService.scattergoriesSetDuration(
            context.sessionId,
            context.participantId,
            event.payload.answerDurationMs
          );
        } else if (event.type === "scattergories:startRound") {
          await sessionService.scattergoriesStartRound(context.sessionId, context.participantId);
        } else if (event.type === "scattergories:updateAnswers") {
          await sessionService.scattergoriesUpdateAnswers(
            context.sessionId,
            context.participantId,
            event.payload.answers
          );
        } else if (event.type === "scattergories:markAnswer") {
          await sessionService.scattergoriesMarkAnswer(
            context.sessionId,
            context.participantId,
            event.payload.promptIndex,
            event.payload.participantId,
            event.payload.valid,
            event.payload.points
          );
        } else if (event.type === "scattergories:nextPrompt") {
          await sessionService.scattergoriesNextPrompt(context.sessionId, context.participantId);
        } else if (event.type === "scattergories:newRound") {
          await sessionService.scattergoriesNewRound(context.sessionId, context.participantId);
        }

        broadcastState(context.sessionId);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unexpected error";
        sendError(socket, message);
      }
    });

    socket.on("close", () => {
      lobbyConnections.delete(socket);
      if (!context) {
        return;
      }
      const closing = context;
      removeConnection(closing.sessionId, (ctx) => ctx.socket === closing.socket);
      if (!connections.get(closing.sessionId)?.length) {
        lastConnectedAt.set(closing.sessionId, Date.now());
      }
    });

    socket.on("error", (error: Error) => {
      app.log.warn({ err: error }, "ws socket error");
    });
  });

  app.setNotFoundHandler(async (request, reply) => {
    if (request.url.startsWith("/api") || request.url.startsWith("/ws")) {
      return reply.code(404).send({ error: "Not found" });
    }
    if (!existsSync(path.join(webDistPath, "index.html"))) {
      return reply.code(404).send({ error: "Frontend not built. Run web build first." });
    }
    const html = await readFile(path.join(webDistPath, "index.html"), "utf8");
    return reply.type("text/html").send(html);
  });

  const heartbeatTimer = setInterval(() => {
    const now = Date.now();
    for (const [sessionId, contexts] of connections.entries()) {
      const survivors: ConnectionContext[] = [];
      for (const ctx of contexts) {
        if (now - ctx.lastSeenAt > DEAD_CONNECTION_MS) {
          try {
            ctx.socket.terminate();
          } catch {
            // ignore
          }
          continue;
        }
        survivors.push(ctx);
      }
      if (survivors.length === 0) {
        connections.delete(sessionId);
        lastConnectedAt.set(sessionId, now);
      } else {
        connections.set(sessionId, survivors);
      }
    }

    for (const [lobbySocket, meta] of [...lobbyConnections.entries()]) {
      if (now - meta.lastSeenAt > DEAD_CONNECTION_MS) {
        try {
          lobbySocket.terminate();
        } catch {
          // ignore
        }
        lobbyConnections.delete(lobbySocket);
      }
    }

    for (const [sessionId, disconnectedAt] of lastConnectedAt.entries()) {
      if (connections.get(sessionId)?.length) {
        continue;
      }
      if (now - disconnectedAt <= ABANDONED_SESSION_MS) {
        continue;
      }
      lastConnectedAt.delete(sessionId);
      sessionService
        .closeSessionUnchecked(sessionId)
        .then((existed) => {
          if (existed) {
            app.log.info({ sessionId }, "closing abandoned session");
            broadcastActiveSessions();
          }
        })
        .catch((error) => {
          app.log.warn({ err: error, sessionId }, "abandoned session cleanup failed");
        });
    }
  }, HEARTBEAT_INTERVAL_MS);

  app.addHook("onClose", async () => {
    clearInterval(heartbeatTimer);
  });

  return { app, sessionService, profileService, connections };
};

const boot = async (): Promise<void> => {
  const { app, sessionService, profileService } = await buildApp();
  await sessionService.load();
  await profileService.load();
  const cleanupTimer = setInterval(() => {
    sessionService.cleanupStaleSessions(1000 * 60 * 60 * 24).catch((error) => app.log.error(error));
  }, 1000 * 60 * 10);
  app.addHook("onClose", async () => {
    clearInterval(cleanupTimer);
  });
  const port = Number(process.env.PORT ?? 3000);
  await app.listen({ port, host: "0.0.0.0" });
};

if (require.main === module) {
  boot().catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exit(1);
  });
}
