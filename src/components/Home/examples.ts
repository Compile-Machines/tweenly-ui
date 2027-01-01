import type { JobMode, PreprocessStep } from "../../interface/Job";

/** What a new video is made with. */
export interface VideoOptions {
  factor: number;
  mode: JobMode;
  preprocess: PreprocessStep[];
}

export interface Example {
  /** Also the name of the files in public/examples. */
  id: string;
  group: string;
  title: string;
  text: string;
  /** The result in the clip was really made with these. */
  options: VideoOptions;
  /** Frames a second of the original. */
  fps: number;
  credit: { title: string; by: string; url: string; license: string; licenseUrl?: string };
}

const CC_BY_3 = { license: "CC BY 3.0", licenseUrl: "https://creativecommons.org/licenses/by/3.0/" };
const COMMONS = "https://commons.wikimedia.org/wiki/File:";

/**
 * The clips were cut, slowed to half speed and put together: the left half is the original, the right half what the
 * Tweenly engine made of it. One file, so both halves always show the same moment.
 */
export const EXAMPLES: Example[] = [
  {
    id: "squirrel",
    group: "Animation",
    title: "Cartoons that glide",
    text: "Cartoons often have few pictures a second. More of them make fast flights easy to follow.",
    options: { factor: 4, mode: "flow", preprocess: [] },
    fps: 30,
    credit: { title: "Big Buck Bunny", by: "Blender Foundation", url: "https://www.bigbuckbunny.org", ...CC_BY_3 },
  },
  {
    id: "sprite",
    group: "Animation",
    title: "Small moves, softer",
    text: "Films run at 24 pictures a second. Four times as many keep small, quick moves soft.",
    options: { factor: 4, mode: "flow", preprocess: [] },
    fps: 24,
    credit: { title: "Sprite Fright", by: "Blender Studio", url: "https://studio.blender.org/projects/sprite-fright/", license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/" },
  },
  {
    id: "skate",
    group: "Sports",
    title: "Every trick, in full",
    text: "Fast moves get the pictures the camera missed. Good for replays and slow motion.",
    options: { factor: 4, mode: "flow", preprocess: [] },
    fps: 29,
    credit: { title: "Freeride Skateboarding & Downhill Slides", by: "GravitySkateboards", url: `${COMMONS}Freeride_Skateboarding_%26_Downhill_Slides.webm`, ...CC_BY_3 },
  },
  {
    id: "kart",
    group: "Gaming",
    title: "From 30 fps to fluid",
    text: "Recordings at 30 frames a second look like the game felt when you played it.",
    options: { factor: 4, mode: "flow", preprocess: [] },
    fps: 30,
    credit: { title: "SuperTuxKart 2.x GP", by: "kimden STK", url: `${COMMONS}SuperTuxKart_2.x_GP_with_24%25_handicap_and_road_tracks_(open_source_Mario_Kart-like_Linux_game).webm`, ...CC_BY_3 },
  },
  {
    id: "train",
    group: "Drone",
    title: "Steady from the air",
    text: "The ground rushes by without stutter when the camera flies low and fast.",
    options: { factor: 4, mode: "flow", preprocess: [] },
    fps: 25,
    credit: { title: "Aerial drone chase of a train", by: "Flykit production", url: `${COMMONS}Aerial_drone_chase_of_a_train.webm`, ...CC_BY_3 },
  },
  {
    id: "old",
    group: "Old videos",
    title: "New life for old film",
    text: "Old film jumps from picture to picture. Denoise takes out the grain first, so the motion is found better.",
    options: { factor: 4, mode: "flow", preprocess: ["denoise"] },
    fps: 18,
    credit: { title: "Arrival of a Train at La Ciotat", by: "the Lumière brothers, 1895", url: `${COMMONS}Arrival_of_a_Train_at_La_Ciotat_(The_Lumi%C3%A8re_Brothers,_1895).webm`, license: "public domain" },
  },
];
