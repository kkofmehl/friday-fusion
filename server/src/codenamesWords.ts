import { shuffleCodenames } from "../../shared/codenamesLogic";

/** Original common nouns. Not the commercial Codenames deck. */
const CODENAMES_WORD_SOURCE: readonly string[] = [
  "eagle", "tiger", "river", "forest", "mountain", "desert", "ocean", "island", "canyon", "glacier",
  "meadow", "cactus", "willow", "pebble", "thunder", "comet", "planet", "orbit", "nebula", "volcano",
  "apple", "banana", "pretzel", "waffle", "mustard", "pepper", "butter", "cereal", "muffin", "noodle",
  "pickle", "radish", "turnip", "walnut", "almond", "coconut", "mango", "lemon", "honey", "yogurt",
  "anchor", "barrel", "button", "candle", "castle", "compass", "diamond", "engine", "fountain", "hammer",
  "jacket", "kettle", "ladder", "mirror", "needle", "paddle", "quilt", "rocket", "saddle", "tunnel",
  "bakery", "bridge", "cabin", "campus", "cellar", "chapel", "circus", "clinic", "harbor", "kitchen",
  "library", "market", "museum", "palace", "prison", "school", "stadium", "theater", "village", "airport",
  "artist", "barber", "captain", "dancer", "doctor", "farmer", "knight", "pilot", "poet", "sailor",
  "singer", "soldier", "teacher", "writer", "chef", "nurse", "mayor", "pirate", "coach", "wizard",
  "balloon", "bicycle", "blanket", "bottle", "camera", "carpet", "clock", "cradle", "crayon", "drawer",
  "fence", "guitar", "helmet", "igloo", "lantern", "magnet", "napkin", "oyster", "pencil", "ribbon",
  "sandal", "scooter", "shovel", "skillet", "sponge", "stapler", "teapot", "trophy", "umbrella", "violin",
  "wallet", "whistle", "zipper", "anvil", "bellows", "chisel", "mallet", "pliers", "dolphin", "falcon",
  "gecko", "hamster", "iguana", "jaguar", "koala", "lobster", "monkey", "octopus", "panda", "quail",
  "rabbit", "salmon", "toucan", "urchin", "vulture", "walrus", "bison", "zebra", "blizzard", "breeze",
  "cyclone", "drizzle", "rainbow", "tornado", "tsunami", "aurora", "horizon", "latitude", "equator", "prairie",
  "tundra", "savanna", "jungle", "swamp", "oasis", "lagoon", "reef", "geyser", "puzzle", "secret",
  "shadow", "signal", "sprint", "voyage", "rescue", "parade", "riddle", "treasure", "crown", "sword",
  "shield", "armor", "throne", "kingdom", "empire", "legend", "myth", "fable", "copper", "bronze",
  "silver", "marble", "granite", "quartz", "crystal", "emerald", "ruby", "sapphire", "amber", "topaz",
  "garnet", "flint", "slate", "cobalt", "ivory", "onyx", "jade", "pearl", "banjo", "cello",
  "flute", "harp", "organ", "piano", "trumpet", "tuba", "cymbal", "bagpipe", "clarinet", "oboe",
  "saxophone", "trombone", "accordion", "ukulele", "marimba", "xylophone", "harmonica", "tambourine", "astronaut", "cowboy",
  "detective", "inventor", "mechanic", "painter", "plumber", "scientist", "scout", "athlete", "goalie", "umpire",
  "referee", "juggler", "magician", "acrobat", "clown", "conductor", "gardener", "librarian", "backpack", "suitcase",
  "briefcase", "envelope", "postcard", "ticket", "globe", "atlas", "diary", "novel", "newspaper", "magazine",
  "textbook", "chalkboard", "eraser", "calculator", "keyboard", "monitor", "printer", "battery", "ketchup", "vinegar",
  "cinnamon", "vanilla", "paprika", "ginger", "nutmeg", "oregano", "basil", "thyme", "saffron", "molasses",
  "caramel", "marshmallow", "popcorn", "dumpling", "lasagna", "burrito", "taco", "sushi", "anchorite", "badger",
  "beacon", "boulder", "bungalow", "cannon", "cargo", "cavern", "chimney", "cobweb", "crater", "crescent",
  "dagger", "donut", "dragon", "dungeon", "eclipse", "falconer", "feather", "festival", "firefly", "flag",
  "forest", "galaxy", "garage", "goblet", "golem", "hammock", "harpoon", "hedgehog", "highway", "hockey",
  "hornet", "hurdle", "iceberg", "javelin", "jigsaw", "journal", "kayak", "kernel", "labyrinth", "lighthouse",
  "locket", "luggage", "mango", "marathon", "meteor", "minotaur", "mosaic", "mustard", "nectar", "nightfall",
  "oasis", "obelisk", "octagon", "olive", "opera", "orchid", "outpost", "panther", "parachute", "pasture",
  "pelican", "pendulum", "phoenix", "picnic", "pirate", "planet", "plaza", "porch", "prairie", "pumpkin",
  "pyramid", "raccoon", "radar", "raft", "raven", "recipe", "relic", "robot", "saddle", "satellite",
  "scarecrow", "scepter", "seagull", "sherbet", "sketch", "skyscraper", "sled", "sling", "snowman", "sparrow",
  "sphinx", "spiral", "stadium", "statue", "steam", "stingray", "stirrup", "summit", "sundial", "swallow",
  "tambour", "teapot", "temple", "thistle", "throne", "ticket", "timber", "tornado", "tower", "tractor",
  "treasure", "tricycle", "trumpet", "tulip", "turbine", "turtle", "unicorn", "valley", "velvet", "vessel",
  "vineyard", "voyage", "wagon", "waterfall", "weasel", "wheat", "windmill", "wizard", "wreath", "yacht",
  "yarn", "yodel", "zebra"
];

export const CODENAMES_WORDS: readonly string[] = [...new Set(CODENAMES_WORD_SOURCE)];

export function pickCodenamesWords(count: number, rng: () => number = Math.random): string[] {
  return shuffleCodenames(CODENAMES_WORDS, rng).slice(0, count);
}
