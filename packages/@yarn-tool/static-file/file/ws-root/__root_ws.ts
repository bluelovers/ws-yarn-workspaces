import { join } from "path";

export const __ROOT_WS = join(__dirname);

export const isWin = process.platform === "win32";

export const __ROOT_WS_TEST = join(__ROOT_WS, "test");

export const __ROOT_WS_FIXTURES = join(__ROOT_WS_TEST, "fixtures");
