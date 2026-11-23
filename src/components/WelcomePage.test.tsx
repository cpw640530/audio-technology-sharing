import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import App from "../App";
import { interfaceCopy } from "../content/knowledge";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", window.location.pathname);
});

it.each([
  ["zh-Hant", interfaceCopy.title["zh-Hant"], "進入知識庫"],
  ["ja", interfaceCopy.title.ja, "オーディオ知識を探る"],
  ["ko", interfaceCopy.title.ko, "오디오 지식 살펴보기"]
] as const)("switches to %s and remembers it after reload", (language, heading, link) => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  window.localStorage.setItem("audio-technology-language", "en");
  const view = render(<App />);
  fireEvent.change(screen.getByRole("combobox", { name: /Language/ }), { target: { value: language } });
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(heading);
  expect(screen.getByRole("link", { name: link })).toBeInTheDocument();
  expect(document.documentElement.lang).toBe(language);
  expect(window.localStorage.getItem("audio-technology-language")).toBe(language);
  view.unmount();
  render(<App />);
  expect(screen.getByRole("combobox", { name: /Language/ })).toHaveValue(language);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(heading);
});

it("uses English when the stored language is unsupported", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  window.localStorage.setItem("audio-technology-language", "__proto__");
  render(<App />);
  expect(screen.getByRole("combobox", { name: /Language/ })).toHaveValue("en");
  expect(document.documentElement.lang).toBe("en");
});

it.each(["zh", "en"] as const)("opens the welcome page and preserves library navigation (%s)", language => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  window.history.replaceState(null, "", window.location.pathname);
  window.localStorage.setItem("audio-technology-language", language);
  const { container } = render(<App />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(interfaceCopy.title[language]);
  expect(container.querySelector(".welcome-message")).toHaveTextContent(language === "zh" ? "图解和交互实验" : "diagrams and interactive experiments");
  expect(container.querySelectorAll(".welcome-enter")).toHaveLength(1);
  expect(screen.queryByTestId("topic-grid")).not.toBeInTheDocument();
  const listener = screen.getByRole("img");
  expect(listener).toHaveAttribute("src", expect.stringContaining("images/welcome-listener-light.png"));
  expect(listener).toHaveAttribute("alt", language === "zh" ? "戴着耳机，闭眼聆听的人物插画" : "An illustrated listener wearing headphones with eyes gently closed");
  expect(listener).toHaveAttribute("width", "1536");
  expect(listener).toHaveAttribute("height", "1024");
  expect(listener).toHaveAttribute("loading", "eager");
  expect(listener).toHaveAttribute("fetchpriority", "high");
  const hero = container.querySelector(".welcome-hero");
  expect(hero).toHaveAttribute("data-motion-paused", "false");
  fireEvent.click(screen.getByRole("button", { name: language === "zh" ? "暂停人物动态" : "Pause portrait motion" }));
  expect(hero).toHaveAttribute("data-motion-paused", "true");
  fireEvent.click(screen.getByRole("button", { name: language === "zh" ? "播放人物动态" : "Play portrait motion" }));
  expect(hero).toHaveAttribute("data-motion-paused", "false");
  expect(container.querySelector("source[type='image/webp']")).toHaveAttribute("srcset", expect.stringContaining("welcome-listener-mobile.webp 768w"));
  expect(container.querySelector("source[type='image/webp']")).toHaveAttribute("srcset", expect.stringContaining("welcome-listener-light.webp 1536w"));
  expect(container.querySelector("source[type='image/webp']")).toHaveAttribute("sizes", "100vw");
  const header = within(screen.getByRole("banner"));
  const music = container.querySelector(".welcome-music");
  expect(header.getByRole("button", { name: language === "zh" ? "播放背景音乐" : "Play background music" })).toBeInTheDocument();
  expect(header.getByRole("combobox", { name: /Language/ })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: language === "zh" ? "进入知识库" : "Explore audio knowledge" })).toHaveAttribute("href", "#top");
  window.history.replaceState(null, "", "#top");
  fireEvent(window, new HashChangeEvent("hashchange"));
  expect(screen.getByTestId("topic-grid")).toBeInTheDocument();
  expect(container.querySelector(".welcome-music")).toBe(music);
  expect(screen.getByRole("link", { name: language === "zh" ? "返回欢迎页" : "Back to welcome page" })).toHaveAttribute("href", "#welcome");
  window.history.replaceState(null, "", "#welcome");
  fireEvent(window, new HashChangeEvent("hashchange"));
  expect(screen.queryByTestId("topic-grid")).not.toBeInTheDocument();
  expect(container.querySelector(".welcome-music")).toBe(music);
  fireEvent.change(screen.getByRole("combobox", { name: /Language/ }), { target: { value: language === "zh" ? "en" : "zh" } });
  expect(screen.getByRole("link", { name: language === "zh" ? "Explore audio knowledge" : "进入知识库" })).toBeInTheDocument();
});
