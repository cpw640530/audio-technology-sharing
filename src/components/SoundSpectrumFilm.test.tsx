import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { SoundSpectrumFilm } from "./SoundSpectrumFilm";
import { parseSiteRoute } from "../content/topicRoutes";

it("omits the optional entry when no video is available", () => {
  const { container } = render(<SoundSpectrumFilm language="en" src="" />);
  expect(container).toBeEmptyDOMElement();
});

it("mounts the player only on demand and keeps a working lab entry after a media error", async () => {
  const user = userEvent.setup();
  const { container } = render(<SoundSpectrumFilm language="en" src="/demo.mp4" />);
  const summary = screen.getByText("Optional film: From sound to spectrum");
  expect(container.querySelector("video")).toBeNull();
  await user.click(summary);
  const video = await screen.findByLabelText("From sound to spectrum");
  expect(video).toHaveAttribute("preload", "none");
  expect(video).not.toHaveAttribute("autoplay");
  fireEvent.error(video);
  expect(screen.getByRole("status")).toHaveTextContent("still try the experiment");
  const href = screen.getByRole("link").getAttribute("href")!;
  expect(parseSiteRoute(href)).toMatchObject({ kind: "lab", entry: { key: "wave-spectrum" }, sharedValues: {} });
  await user.click(summary);
  await user.click(summary);
  expect(await screen.findByLabelText("From sound to spectrum")).toBeInTheDocument();
});
