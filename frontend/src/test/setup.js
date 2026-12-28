import "@testing-library/jest-dom/vitest"; // adds matchers such as toBeDisabled()
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup(); // remove rendered components so tests do not affect each other
});
