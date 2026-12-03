import { waitFor, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { categories, interfaceCopy } from "./content/knowledge";
import { getTopicKey, relatedTopics } from "./content/relatedTopics";
import { MeetingScenarioGuide } from "./components/MeetingScenarioGuide";

vi.mock("./components/TopicGrid", () => import("./test/TopicBrowserStub"));

describe("Audio knowledge app", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "#top");
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    window.localStorage.setItem("audio-technology-language", "zh");
  });

  it("removes the homepage graph while preserving article-local related knowledge", async () => {
    const user = userEvent.setup();
    render(<App/>);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "关系图" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "知识关系图" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "浏览方式" })).not.toBeInTheDocument();
    fireEvent.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: /什么是声音/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1, name: "什么是声音" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "当前主题与关联知识" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "返回知识库" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.queryByRole("heading", { name: "知识关系图" })).not.toBeInTheDocument();
    expect(screen.getByTestId("topic-grid")).toBeInTheDocument();
  }, 15000);

  it("restores article position only when returning directly from its lab", async () => {
    const original = Object.getOwnPropertyDescriptor(window, "scrollY");
    render(<App/>);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    try {
      fireEvent.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: /什么是声音/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      Object.defineProperty(window, "scrollY", { configurable: true, value: 840 });
      fireEvent.scroll(window);
      fireEvent.click(screen.getByRole("button", { name: "打开声音波形实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(document.documentElement.scrollTop).toBe(0);
      fireEvent.click(screen.getByRole("button", { name: "返回详细内容" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(document.documentElement.scrollTop).toBe(840);
      const explorer = screen.getByRole("complementary", { name: "知识导航" });
      fireEvent.click(within(explorer).getByRole("link", { name: "麦克风" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(document.documentElement.scrollTop).toBe(0);
    } finally {
      if (original) Object.defineProperty(window, "scrollY", original);
      document.documentElement.scrollTop = 0;
    }
  });

  it.each(["zh", "en"] as const)("connects Quartz explorer, local graph and article routes (%s)", async language => {
    window.localStorage.setItem("audio-technology-language", language);
    const user = userEvent.setup();
    render(<App/>);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const home = document.querySelector(".quartz-home");
    expect(home?.querySelector(".quartz-home-sidebar input[type=search]")).toBeInTheDocument();
    expect(home?.querySelector(".quartz-home-right .learning-paths")).toBeInTheDocument();
    await user.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: language === "zh" ? /什么是声音/ : /What Sound Is/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const explorer = screen.getByRole("complementary", { name: language === "zh" ? "知识导航" : "Knowledge navigation" });
    expect(within(explorer).getByRole("link", { name: language === "zh" ? "什么是声音" : "What Sound Is" })).toHaveAttribute("aria-current", "page");
    const map = screen.getByRole("group", { name: language === "zh" ? "当前主题与关联知识" : "Current topic and related knowledge" });
    fireEvent.click(within(map).getByRole("link", { name: language === "zh" ? "麦克风" : "Microphones" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1, name: language === "zh" ? "麦克风" : "Microphones" })).toBeInTheDocument();
    const search = screen.getByRole("searchbox", { name: language === "zh" ? "搜索导航主题" : "Search navigation topics" });
    await user.type(search, "ALSA");
    await user.click(within(screen.getByRole("navigation", { name: language === "zh" ? "全部主题" : "All topics" })).getByRole("link", { name: language === "zh" ? "ALSA 框架" : "ALSA Framework" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1, name: language === "zh" ? "ALSA 框架" : "ALSA Framework" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: language === "zh" ? "章节目录" : "Page contents" })).toBeInTheDocument();
  });

  it.each(["ja", "ko"] as const)("searches translated content and switches an open article in place (%s)", async language => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), language);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const topic = categories[0].topics[0];
    await user.type(screen.getByRole("searchbox"), topic.title[language]);
    const grid = within(screen.getByTestId("topic-grid"));
    await user.click(grid.getByRole("button", { name: new RegExp(topic.title[language]) }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1, name: topic.title[language] })).toBeInTheDocument();
    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1, name: topic.title.en })).toBeInTheDocument();
    expect(screen.queryByRole("searchbox", { name: interfaceCopy.searchLabel.en })).not.toBeInTheDocument();
  });

  it("shows seven external references on the homepage and switches their language", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const references = screen.getByRole("region", { name: "参考与延伸阅读" });
    const links = within(references).getAllByRole("link");
    expect(links).toHaveLength(7);
    expect(links.map(link => link.getAttribute("href"))).toEqual([
      "https://ciechanow.ski/sound/",
      "https://learningsynths.ableton.com/",
      "https://musiclab.chromeexperiments.com/",
      "https://soundlab.sciencemusic.org/",
      "https://www.whyyouhearwhatyouhear.com/",
      "https://asp.virtual-acoustics.org/",
      "https://www.soundonsound.com/techniques"
    ]);
    for (const link of links) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(within(references).getByText(/通过交互图解理解空气振动/)).toBeInTheDocument();
    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("region", { name: "References and Further Reading" })).toBeInTheDocument();
    expect(screen.getByText(/Interactive explanations of air vibration/)).toBeInTheDocument();
    await user.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: /What Sound Is/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.queryByRole("region", { name: "References and Further Reading" })).not.toBeInTheDocument();
  });

  it("defines bounded, unique and resolvable related knowledge for every topic", () => {
    const topics = categories.flatMap(category => category.topics);
    const keys = topics.map(getTopicKey);
    expect(new Set(keys).size).toBe(topics.length);
    expect(keys).not.toContain(undefined);
    for (const key of keys) {
      const relations = relatedTopics[key!];
      expect(relations.length).toBeGreaterThanOrEqual(2);
      expect(relations.length).toBeLessThanOrEqual(3);
      expect(new Set(relations.map(item => item.target)).size).toBe(relations.length);
      for (const relation of relations) {
        expect(keys).toContain(relation.target);
        expect(relation.target).not.toBe(key);
        expect(relation.reason.zh.trim()).not.toBe("");
        expect(relation.reason.en.trim()).not.toBe("");
      }
    }
  });

  it.each((["zh", "en"] as const).flatMap(language =>
    ["ai-asr", "microphone", "alsa", "ai-enhancement"].map(key => ({ language, key }))
  ))("opens related guides and preserves lab returns from $key ($language)", async ({ language, key }) => {
    window.localStorage.setItem("audio-technology-language", language);
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const topics = categories.flatMap(category => category.topics);
    const source = topics.find(topic => getTopicKey(topic) === key)!;
    const sourceKey = getTopicKey(source)!;
    for (const relation of relatedTopics[sourceKey]) {
      const card = within(screen.getByTestId("topic-grid")).getAllByRole("button")
        .find(button => button.querySelector("h3")?.textContent === source.title[language]);
      await user.click(card!);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      const region = screen.getByRole("region", { name: language === "zh" ? "相关知识" : "Related knowledge" });
      const pager = screen.getByRole("navigation", { name: language === "zh" ? "详细内容导航" : "Detailed topic navigation" });
      expect(region.compareDocumentPosition(pager) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      const target = topics.find(topic => getTopicKey(topic) === relation.target)!;
      await user.click(within(region).getByRole("link", { name: target.title[language] }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(screen.getByRole("main").querySelector("h1")).toHaveTextContent(target.title[language]);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      if (target.detail.lab) {
        await user.click(screen.getByRole("button", { name: target.detail.lab.buttonLabel[language] }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
        expect(screen.queryByRole("region", { name: language === "zh" ? "相关知识" : "Related knowledge" })).not.toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: language === "zh" ? "返回详细内容" : /^Back to detailed (content|guide)$/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      } else {
        expect(document.querySelector(".system-audio-inline")).toBeInTheDocument();
      }
      expect(screen.getByRole("main").querySelector("h1")).toHaveTextContent(target.title[language]);
      await user.click(screen.getByRole("button", { name: language === "zh" ? "返回知识库" : "Back to knowledge base" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      await user.click(within(screen.getByRole("region", { name: language === "zh" ? "知识分类" : "Knowledge Areas" })).getByRole("button", { name: language === "zh" ? /全部/ : /All/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    }
  });

  it("defaults to English when no language preference is stored", async () => {
    window.localStorage.removeItem("audio-technology-language");

    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "Audio Technology Sharing" })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Knowledge Outline" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Topic Cards" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /Language/ })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "音频技术分享" })).not.toBeInTheDocument();
  });

  it.each(["zh", "en", "zh-Hant", "ja", "ko"] as const)("links the waveform-spectrum guide, lab and adjacent card (%s)", async language => {
    window.localStorage.setItem("audio-technology-language", language);
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const topics = categories[0].topics;
    const topic = topics.find(item => item.detail.lab?.type === "wave-spectrum")!;
    const previous = topics.find(item => item.detail.lab?.type === "sound-wave")!;
    fireEvent.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: new RegExp(topic.title[language]) }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const main = screen.getByRole("main", { name: topic.title[language] });
    fireEvent.click(within(main).getByRole("button", { name: topic.detail.lab!.buttonLabel[language] }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(topic.detail.lab!.title[language]);
    fireEvent.change(screen.getByRole("slider", { name: "500 Hz" }), { target: { value: "0" } });
    expect(screen.queryByTestId("spectrum-line-1")).not.toBeInTheDocument();
    fireEvent.click(document.querySelectorAll<HTMLButtonElement>(".sound-lab-back-actions button")[1]);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: topic.title[language] })).toBeInTheDocument();
    fireEvent.click(document.querySelectorAll<HTMLButtonElement>(".topic-pager button")[0]);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: previous.title[language] })).toBeInTheDocument();
    fireEvent.click(document.querySelectorAll<HTMLButtonElement>(".topic-pager button")[2]);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: topic.title[language] })).toBeInTheDocument();
  });

  it.each(["zh", "en"] as const)("keeps fundamentals definitions unique and diagrams in their chapters (%s)", async language => {
    window.localStorage.setItem("audio-technology-language", language);
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const topics = categories.find(category => category.id === "fundamentals")!.topics;
    for (const topic of topics) {
      const card = within(screen.getByTestId("topic-grid")).getAllByRole("button")
        .find(button => button.querySelector("h3")?.textContent === topic.title[language]);
      await user.click(card!);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      if (topic.title.en === "Sound and Audio Units") {
        for (const term of topic.detail.termExplanations!.slice(0, 4)) {
          expect(screen.getAllByText(term.explanation[language])).toHaveLength(1);
        }
      }
      if (topic.title.en === "What Sound Is") {
        const term = topic.detail.termExplanations!.find(term => term.name.en === "From pressure to PCM")!;
        expect(screen.queryByText(term.explanation[language])).not.toBeInTheDocument();
      }
      if (topic.title.en === "Digital Audio Basics") {
        const image = screen.getByRole("img", { name: language === "zh" ? "不足采样产生混叠与足够采样的对比" : "Undersampling aliasing compared with adequate sampling" });
        expect(image.closest("section")?.querySelector("h2")).toHaveTextContent(language === "zh" ? "采样与奈奎斯特频率" : "Sampling and the Nyquist frequency");
        expect(image.querySelectorAll("text")).toHaveLength(8);
        expect(screen.getByText("SQNR ≈ 6.02n + 1.76 dB")).toBeInTheDocument();
        expect(screen.getByText(language === "zh" ? /不是任意信号或设备的实测动态范围/ : /not the measured dynamic range/)).toBeInTheDocument();
      }
      if (topic.title.en === "Listening Perception and Metrics") {
        expect(screen.getByText(language === "zh" ? /真峰值单独用 dBTP 测量/ : /true peak is measured separately in dBTP/)).toBeInTheDocument();
      }
      await user.click(screen.getByRole("button", { name: language === "zh" ? "返回知识库" : "Back to knowledge base" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    }
  });

  it.each(["zh", "en"] as const)("keeps unit formulas in the guide and calculators in the lab (%s)", async language => {
    window.localStorage.setItem("audio-technology-language", language);
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(screen.getByTestId("topic-grid")).getByRole("button", {
      name: language === "zh" ? /声音与音频单位/ : /Sound and Audio Units/
    }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByText("dB = 20 log10(A2 / A1)")).toBeInTheDocument();
    expect(screen.getByText("dB = 10 log10(P2 / P1)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: language === "zh" ? "打开声音与音频单位实验室" : /Open.*units lab/i }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.queryByText("dB = 20 log10(A2 / A1)")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: language === "zh" ? "常用换算关系" : "Common conversion relationships" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: language === "zh" ? "自动换算器" : "Automatic converter" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: language === "zh" ? "距离声压衰减计算器" : "Distance SPL loss calculator" })).toBeInTheDocument();
  });

  it.each(["zh", "en"] as const)("keeps codec comparisons in the article without a separate lab (%s)", async language => {
    window.localStorage.setItem("audio-technology-language", language);
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const topic = categories.flatMap(category => category.topics).find(topic => topic.title.en === "Audio Codecs")!;
    const card = within(screen.getByTestId("topic-grid")).getAllByRole("button")
      .find(button => button.querySelector("h3")?.textContent === topic.title[language]);
    await user.click(card!);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const tableName = language === "zh" ? "编码和采样率对比表" : "Codec and sample-rate comparison tables";
    expect(screen.getByRole("region", { name: tableName })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "MP3" })).toBeInTheDocument();
    const formatHeading = screen.getByRole("heading", { name: language === "zh" ? "格式对比" : "Codec comparison" });
    const termsHeading = screen.getByRole("heading", { name: language === "zh" ? "编解码术语" : "Codec terms" });
    const boundaryHeading = screen.getByRole("heading", { name: language === "zh" ? "工程边界" : "Engineering boundary" });
    expect(formatHeading.compareDocumentPosition(termsHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(termsHeading.compareDocumentPosition(boundaryHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const codecDetails = screen.getByLabelText(language === "zh" ? "MP3 原理与示例" : "MP3 principle and example");
    const disclosure = codecDetails.closest("details")!;
    const example = disclosure.querySelector("dd")!;
    expect(disclosure).not.toHaveAttribute("open");
    expect(example).not.toBeVisible();
    await user.click(codecDetails);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(disclosure).toHaveAttribute("open");
    expect(example).toBeVisible();
    await user.click(codecDetails);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(disclosure).not.toHaveAttribute("open");
    expect(topic.detail.lab).toBeUndefined();
    expect(screen.queryByRole("button", { name: /打开音频编解码实验室|Open audio codec lab/ })).not.toBeInTheDocument();
    expect(screen.getByRole("table", { name: language === "zh" ? "场景选型" : "Use-case selection" })).toBeInTheDocument();
  });

  it.each(categories.flatMap(category => category.topics)
    .filter(topic => topic.detail.lab)
    .flatMap(topic => (["zh", "en"] as const).map(language => ({ topic, language, title: topic.title[language] }))))
  ("returns from $title lab to its guide and knowledge base ($language)", async ({ topic, language }) => {
    window.localStorage.setItem("audio-technology-language", language);
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const card = within(screen.getByTestId("topic-grid")).getAllByRole("button")
      .find(button => button.querySelector("h3")?.textContent === topic.title[language]);
    expect(card).toBeDefined();
    await user.click(card!);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const title = screen.getByRole("main").querySelector("h1")?.textContent;
    if (topic.detail.lab?.type === "ai-audio" && topic.detail.lab.initialMode !== "overview") {
      const paragraphs = Array.from(document.querySelectorAll(".sound-topic-intro p"));
      expect(paragraphs.map(p => p.textContent)).toEqual(topic.detail.explanation[language].split("\n\n"));
    }
    const contents = screen.getByRole("navigation", { name: language === "zh" ? "章节目录" : "Page contents" });
    const headings = Array.from(document.querySelectorAll(".sound-topic-content h2"));
    const links = within(contents).getAllByRole("link");
    expect(links.map(link => link.textContent)).toEqual(headings.map(heading => heading.textContent));
    links.forEach((link, index) => expect(document.querySelector(link.getAttribute("href")!)).toBe(headings[index]));
    await user.click(screen.getByRole("button", { name: topic.detail.lab!.buttonLabel[language] }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: language === "zh" ? "返回详细内容" : /^Back to detail/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main").querySelector("h1")).toHaveTextContent(title!);
    await user.click(screen.getByRole("button", { name: topic.detail.lab!.buttonLabel[language] }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: language === "zh" ? "返回知识库" : "Back to knowledge base" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByTestId("topic-grid")).toBeInTheDocument();
  });

  it("navigates the fundamental guides without crossing category boundaries", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /什么是声音/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "上一张卡片" })).toBeDisabled();
    for (const title of ["读懂波形与频谱", "数字音频基础", "声音与音频单位", "听感与指标"]) {
      await user.click(screen.getByRole("button", { name: "下一张卡片" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(screen.getByRole("main", { name: title })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "下一张卡片" })).toBeDisabled();
    for (const title of ["声音与音频单位", "数字音频基础", "读懂波形与频谱", "什么是声音"]) {
      await user.click(screen.getByRole("button", { name: "上一张卡片" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(screen.getByRole("main", { name: title })).toBeInTheDocument();
    }
    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Previous topic" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Back to topics" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("region", { name: "Topic Cards" })).toBeInTheDocument();
  });

  it("navigates the audio software guides in card order", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频软件/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /系统音频架构/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("main", { name: "系统音频架构" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "上一张卡片" })).toBeDisabled();

    for (const title of ["ALSA 框架", "实时音频处理", "音频编解码"]) {
      await user.click(screen.getByRole("button", { name: "下一张卡片" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(screen.getByRole("main", { name: title })).toBeInTheDocument();
    }

    expect(screen.getByRole("button", { name: "下一张卡片" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "上一张卡片" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: "实时音频处理" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "返回知识分类" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByTestId("topic-grid")).toBeInTheDocument();
    expect(within(screen.getByTestId("topic-grid")).getAllByRole("button")).toHaveLength(4);
  });

  it("switches microphone anatomy and explains its components in both languages", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: /^音频硬件 麦克风/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const diagram = screen.getByRole("region", { name: "麦克风实物与剖面图解" });
    expect(within(diagram).getByRole("img", { name: /Shure SM58/ })).toHaveAttribute("src", expect.stringContaining("microphone-dynamic.jpg"));
    await user.click(within(diagram).getByRole("button", { name: "音圈" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(diagram).getByText(/线圈在磁隙内运动产生感应电压/)).toBeInTheDocument();
    await user.click(within(diagram).getByRole("button", { name: "驻极体咪头" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(diagram).getByRole("img", { name: "驻极体外部偏置简化电路" })).toBeInTheDocument();
    expect(within(diagram).getByRole("link", { name: /爱上半导体/ })).toHaveAttribute("href", "https://www.bilibili.com/video/BV1mB4y1x7pV/");
    await user.click(within(diagram).getByRole("button", { name: "3. JFET" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(diagram).getByText(/高输入阻抗的 JFET/)).toBeInTheDocument();
    await user.click(within(diagram).getByRole("button", { name: "数字 MEMS 麦" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(diagram).queryByRole("img", { name: "驻极体外部偏置简化电路" })).not.toBeInTheDocument();
    expect(within(diagram).getByRole("button", { name: "1. 声孔" })).toHaveAttribute("aria-pressed", "true");
    await user.click(within(diagram).getByRole("button", { name: "3. ASIC" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(diagram).getByText(/PDM 需后端抽取为 PCM/)).toBeInTheDocument();
    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("img", { name: "Digital MEMS cross-section schematic" })).toBeInTheDocument();
    expect(screen.getByText(/PDM needs downstream decimation/)).toBeInTheDocument();
  });

  it.each(["zh", "en"] as const)("separates microphone polar geometry from readable teaching scores (%s)", async language => {
    window.localStorage.setItem("audio-technology-language", language);
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: language === "zh" ? /^音频硬件 麦克风/ : /Microphones/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByText(language === "zh" ? /数字麦在内部完成转换/ : /Digital microphones convert internally/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: language === "zh" ? "打开麦克风实验室" : "Open microphone lab" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const chart = screen.getByRole("img", { name: language === "zh" ? "麦克风指向性极坐标图" : "Microphone polar pattern chart" });
    const readouts = screen.getByLabelText(language === "zh" ? "拾音教学结果" : "Pickup teaching results");
    expect(chart).toHaveAttribute("viewBox", "-20 0 420 400");
    expect(chart.contains(readouts)).toBe(false);
    expect(screen.getByText(language === "zh" ? /评分不是实测 SNR/ : /scores are not measured SNR/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: language === "zh" ? "8 字形" : "Figure-8" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    fireEvent.change(screen.getByRole("slider", { name: language === "zh" ? "声源角度" : "Source angle" }), { target: { value: "90" } });
    const level = within(readouts).getByText(language === "zh" ? "拾音强度" : "Pickup level").nextElementSibling;
    expect(level).toHaveTextContent("0%");
    fireEvent.change(screen.getByRole("slider", { name: language === "zh" ? "声源角度" : "Source angle" }), { target: { value: "0" } });
    expect(level).not.toHaveTextContent(/^0%$/);
    const principleButtons = within(screen.getByRole("group", { name: language === "zh" ? "麦克风工作原理类型" : "Microphone principle type" })).getAllByRole("button");
    for (const button of principleButtons) {
      await user.click(button);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(button).toHaveAttribute("aria-pressed", "true");
      expect(principleButtons.filter(item => item.getAttribute("aria-pressed") === "true")).toHaveLength(1);
    }
    await user.click(screen.getByRole("button", { name: language === "zh" ? "返回详细内容" : "Back to detailed content" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: language === "zh" ? "麦克风" : "Microphones", level: 1 })).toBeInTheDocument();
  });

  it("links chapters without changing the route and refreshes the contents on the next topic", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: /^音频硬件 麦克风/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const contents = screen.getByRole("navigation", { name: "章节目录" });
    expect(within(contents).getAllByRole("link")).toHaveLength(7);
    for (const [index, link] of within(contents).getAllByRole("link").entries()) {
      const section = document.querySelector(link.getAttribute("href")!)!;
      expect(section).not.toBeNull();
      vi.spyOn(section, "getBoundingClientRect").mockReturnValue({ top: (index - 4) * 300 } as DOMRect);
    }
    const target = screen.getByRole("heading", { name: "输出如何接入系统" });
    const scroll = vi.fn();
    target.scrollIntoView = scroll;
    const hash = window.location.hash;
    await user.click(within(contents).getByRole("link", { name: "输出如何接入系统" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(target).toHaveFocus();
    expect(scroll).toHaveBeenCalledWith({ block: "start", behavior: "instant" });
    expect(window.location.hash).toBe(hash);
    expect(within(contents).getByRole("link", { name: "输出如何接入系统" })).toHaveAttribute("aria-current", "location");
    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("navigation", { name: "Page contents" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next topic" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const nextContents = screen.getByRole("navigation", { name: "Page contents" });
    const destinations = within(nextContents).getAllByRole("link").map(link => link.getAttribute("href"));
    expect(new Set(destinations).size).toBe(destinations.length);
    expect(within(nextContents).queryByRole("link", { name: "Connect the output to the system" })).not.toBeInTheDocument();
    expect(within(nextContents).getAllByRole("link").map(link => link.textContent))
      .toEqual(Array.from(document.querySelectorAll(".sound-topic-content h2")).map(heading => heading.textContent));
  });

  it("navigates hardware guides and returns from each lab in both languages", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    for (const zh of [true, false]) {
      if (!zh) await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      await user.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: zh ? /^音频硬件 麦克风/ : /Microphones/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      const titles = zh
        ? ["麦克风", "数字音频接口 / 传输协议", "功放与扬声器"]
        : ["Microphones", "Digital Audio Interfaces / Transport Protocols", "Amplifiers and Speakers"];
      expect(screen.getByRole("button", { name: zh ? "上一张卡片" : "Previous topic" })).toBeDisabled();
      for (const [index, title] of titles.entries()) {
        const page = screen.getByRole("main", { name: title });
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        await user.click(within(page).getByRole("button", { name: zh ? /^打开/ : /^Open/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
        await user.click(screen.getByRole("button", { name: zh ? "返回详细内容" : "Back to detailed content" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
        expect(screen.getByRole("main", { name: title })).toBeInTheDocument();
        if (index < titles.length - 1) await user.click(screen.getByRole("button", { name: zh ? "下一张卡片" : "Next topic" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      }
      expect(screen.getByRole("button", { name: zh ? "下一张卡片" : "Next topic" })).toBeDisabled();
      await user.click(screen.getByRole("button", { name: zh ? "上一张卡片" : "Previous topic" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(screen.getByRole("main", { name: titles[titles.length - 2] })).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: zh ? "返回知识库" : "Back to knowledge base" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(within(screen.getByTestId("topic-grid")).getAllByRole("button")).toHaveLength(titles.length);
    }
  });

  it("opens robot anatomy and updates scene geometry without implying single-mic localization", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(screen.getByRole("region", { name: "知识分类" })).getByRole("button", { name: /应用场景/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: /机器人音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const topicPage = screen.getByRole("main", { name: "机器人音频" });
    await user.click(within(topicPage).getByRole("button", { name: "打开机器人音频实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const lab = screen.getByRole("main", { name: "机器人音频实验室" });
    expect(within(lab).getByRole("img", { name: "机器人音频部件结构图" })).toBeInTheDocument();
    await user.click(within(lab).getByRole("button", { name: "关节与电机" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(lab).getByText(/隔振、麦克风布局/)).toBeInTheDocument();
    await user.click(within(lab).getByRole("button", { name: "工作场景" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(lab).getByTestId("robot-bearing")).toHaveTextContent("-45°");
    fireEvent.change(within(lab).getByRole("slider", { name: "机器人朝向" }), { target: { value: "90" } });
    expect(within(lab).getByTestId("robot-bearing")).toHaveTextContent("-135°");
    await user.selectOptions(within(lab).getByRole("combobox", { name: "麦克风数量" }), "1");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(lab).getByTestId("robot-bearing")).toHaveTextContent("单麦：不提供阵列定位");
    await user.click(within(lab).getByRole("checkbox", { name: "播报状态（示意）" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(lab).getByRole("button", { name: /2 AEC/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(lab).getByText(/播报已开启/)).toBeInTheDocument();
    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: "Robot Audio Lab" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back to detailed content" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: "Robot Audio" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back to knowledge base" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByTestId("topic-grid")).toBeInTheDocument();
  });

  it("opens the Bluetooth application lab and separates permanent loss from late arrival", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "应用场景" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: /蓝牙音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const topicPage = screen.getByRole("main", { name: "蓝牙音频：无线传输、编码与延迟" });
    await user.click(within(topicPage).getByRole("button", { name: "打开蓝牙音频实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "蓝牙音频链路实验室" })).toBeInTheDocument();
    expect(screen.getByTestId("bluetooth-payload")).toHaveTextContent("200.0 B");
    expect(screen.getByTestId("bluetooth-latency")).toHaveTextContent("80 ms");
    fireEvent.change(screen.getByRole("slider", { name: "最大额外到达延迟" }), { target: { value: "120" } });
    expect(screen.getByRole("img", { name: /按时.*迟到.*丢失 5/ })).toBeInTheDocument();
    expect(screen.getByTestId("bluetooth-packet-summary")).not.toHaveTextContent("迟到 0");
    fireEvent.change(screen.getByRole("slider", { name: "接收缓冲等待" }), { target: { value: "160" } });
    expect(screen.getByTestId("bluetooth-packet-summary")).toHaveTextContent("迟到 0");
    expect(screen.getByTestId("bluetooth-packet-summary")).toHaveTextContent("永久丢失 5");
    expect(screen.getByTestId("bluetooth-latency")).toHaveTextContent("200 ms");
    await user.selectOptions(screen.getByRole("combobox", { name: "蓝牙编码器" }), "LDAC");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByTestId("bluetooth-payload")).toHaveTextContent("825.0 B");
    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Bluetooth Audio Link Lab" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Bluetooth codec" })).toHaveValue("LDAC");
    await user.click(screen.getByRole("button", { name: "Back to detailed content" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: "Bluetooth Audio: Wireless Transport, Coding, and Latency" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back to knowledge base" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByTestId("topic-grid")).toBeInTheDocument();
  });

  it("navigates application topics in card order", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "应用场景" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /蓝牙音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    for (const title of ["会议与通信", "机器人音频", "车载声学", "IoT 与内容创作"]) {
      await user.click(screen.getByRole("button", { name: "下一张卡片" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(screen.getByRole("main", { name: title })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "下一张卡片" })).toBeDisabled();
  });

  it("switches between Chinese and English interface copy", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    expect(screen.getByRole("heading", { name: "音频技术分享" })).toBeInTheDocument();
    const backgroundWave = container.querySelector(".background-wave");
    expect(backgroundWave?.querySelector("canvas")).toBeInstanceOf(HTMLCanvasElement);
    expect(backgroundWave).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("heading", { name: "内容路线图" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "写作原则" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "文档" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "查看 Markdown 大纲" })).not.toBeInTheDocument();
    const outline = screen.getByRole("complementary", { name: "知识分类大纲" });
    expect(within(outline).getByRole("heading", { name: "知识分类大纲" })).toBeInTheDocument();
    expect(within(outline).getByText("音频基础")).toBeInTheDocument();
    expect(within(outline).getByText("什么是声音")).toBeInTheDocument();
    expect(within(outline).getByText("IoT 与内容创作")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "主题卡片" })).toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "Audio Technology Sharing" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Content Roadmap" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Writing Principles" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Docs" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open Markdown outline" })).not.toBeInTheDocument();
    const englishOutline = screen.getByRole("complementary", { name: "Knowledge Outline" });
    expect(within(englishOutline).getByRole("heading", { name: "Knowledge Outline" })).toBeInTheDocument();
    expect(within(englishOutline).getByText("Audio Fundamentals")).toBeInTheDocument();
    expect(within(englishOutline).getByText("What Sound Is")).toBeInTheDocument();
    expect(within(englishOutline).getByText("IoT and Content Creation")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Topic Cards" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /Language/ })).toBeInTheDocument();
  });

  it("filters topics by category", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /AI 音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const topicGrid = screen.getByTestId("topic-grid");
    expect(within(topicGrid).getByText("AI 音频总流程")).toBeInTheDocument();
    expect(within(topicGrid).getByText("语音识别 ASR")).toBeInTheDocument();
    expect(within(topicGrid).getByText("音频生成")).toBeInTheDocument();
    expect(within(topicGrid).getByText("AI 音频事件识别")).toBeInTheDocument();
    expect(within(topicGrid).getByText("AI 音频增强")).toBeInTheDocument();
    expect(within(topicGrid).getByText("AI 音频编码")).toBeInTheDocument();
    expect(within(topicGrid).queryByText("麦克风")).not.toBeInTheDocument();
  });

  it("opens an article directly from the knowledge outline and clears the previous search", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const search = screen.getByRole("searchbox", { name: "搜索知识点" });
    await user.type(search, "FFT");
    const outline = screen.getByRole("complementary", { name: "知识分类大纲" });
    await user.click(within(outline).getByRole("link", { name: "麦克风" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { level: 1, name: "麦克风" })).toBeInTheDocument();
    const navigation = screen.getByRole("complementary", { name: "知识导航" });
    expect(within(navigation).getByRole("link", { name: "麦克风" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "返回知识库" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("searchbox", { name: "搜索知识点" })).toHaveValue("");
    const topicGrid = screen.getByTestId("topic-grid");
    const microphoneCard = document.getElementById("topic-hardware-Microphones");
    expect(microphoneCard).toBeInTheDocument();
    expect(within(topicGrid).queryByText("什么是声音")).not.toBeInTheDocument();
  });

  it("keeps AI event theory in the article and detection controls in the lab", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /AI 音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /AI 音频事件识别/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "AI 音频事件识别" });
    expect(within(details).getByRole("heading", { name: "声音事件检测 · SED" })).toBeVisible();
    expect(within(details).getByText("Dog bark: [2.23, 2.56) s")).toBeVisible();
    expect(within(details).queryByRole("slider", { name: /分数阈值/ })).not.toBeInTheDocument();
    await user.click(within(details).getByText("进阶阅读", { selector: "summary" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(details).getByRole("heading", { name: "工程技术剖面" })).toBeInTheDocument();
    expect(within(details).getByText("LBCE = -Σc[yc log pc + (1-yc)log(1-pc)]")).toBeInTheDocument();
    const modelSection = within(details).getByRole("region", { name: "经典与补充方案" });
    for (const model of ["YAMNet", "PANNs", "AST", "BEATs", "CLAP"]) expect(within(modelSection).getByText(model)).toBeInTheDocument();
    for (const title of ["全面概述", "核心技术", "应用场景", "挑战", "未来趋势"]) {
      const summary = within(details).getByText(title, { selector: "summary" });
      expect(summary.closest("details")).not.toHaveAttribute("open");
      await user.click(summary);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(summary.closest("details")).toHaveAttribute("open");
    }
    await user.click(within(details).getByRole("button", { name: "打开 AI 音频事件识别实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const lab = screen.getByRole("main", { name: "AI 音频事件识别实验室" });
    expect(within(lab).getByRole("heading", { name: "AI 音频事件识别实验室" })).toBeInTheDocument();
    expect(within(lab).getByRole("heading", { name: "从类别分数到事件时间轴" })).toBeInTheDocument();
    expect(within(lab).queryByText("进阶阅读", { selector: "summary" })).not.toBeInTheDocument();
    expect(within(lab).queryByRole("list", { name: "AI 音频事件识别图解流程" })).not.toBeInTheDocument();
    expect(within(lab).getByRole("slider", { name: /分数阈值/ })).toBeInTheDocument();
    fireEvent.change(within(lab).getByRole("combobox", { name: "最短保留时长" }), { target: { value: "2" } });
    expect(within(lab).getByTestId("event-result-1")).toHaveTextContent("误报 / 漏检时长: 0.0 / 0.5 s");
    expect(within(lab).queryByRole("heading", { name: "工程技术剖面" })).not.toBeInTheDocument();
    expect(within(lab).getByText("哭声")).toBeInTheDocument();
    expect(within(lab).getByText("玻璃破碎")).toBeInTheDocument();
    expect(within(lab).getByText("狗叫声")).toBeInTheDocument();
    expect(within(lab).queryByRole("img", { name: "AI 音频处理可视化" })).not.toBeInTheDocument();
    expect(within(lab).queryByRole("button", { name: "AI 编码" })).not.toBeInTheDocument();
    await user.click(within(lab).getByRole("button", { name: "片段标签" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(lab).queryByRole("combobox", { name: "最短保留时长" })).not.toBeInTheDocument();
  });

  it("explains ASR modules with concrete inputs, processing, outputs, and lab scenarios", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /AI 音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /语音识别 ASR/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "语音识别 ASR" });
    expect(within(details).getByText(/PCM 每秒有 16000 个振幅值/)).toBeInTheDocument();
    await user.click(within(details).getByText("分帧加窗", { selector: "summary" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(details).getByText(/相邻帧重叠 240 点/)).toBeInTheDocument();
    expect(within(details).getAllByText("log-mel / MFCC").length).toBeGreaterThan(0);
    expect(within(details).getByText(/把每帧语音变成更接近人耳听感的频率能量图/)).toBeInTheDocument();
    await user.click(within(details).getByText("Encoder 编码器", { selector: "summary" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(details).getByText("CTC / Attention / Transducer", { selector: "summary" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(details).getByText(/CTC 适合把很多帧对齐到较短 token 序列/)).toBeInTheDocument();
    await user.click(within(details).getByText("解码与后处理", { selector: "summary" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(details).getByText(/热词可参与解码而非事后替换/)).toBeInTheDocument();
    expect(within(details).getByRole("group", { name: "识别路线" })).toBeInTheDocument();
    await user.click(within(details).getByText("进阶阅读", { selector: "summary" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(details).getByRole("heading", { name: "工程技术剖面" })).toBeInTheDocument();
    expect(within(details).getByText("WER = (S + D + I) / N")).toBeInTheDocument();
    const modelSection = within(details).getByRole("region", { name: "经典与补充方案" });
    for (const model of ["Conformer / RNNT", "wav2vec 2.0", "Whisper", "Paraformer / FunASR", "GPT-4o transcribe"]) expect(within(modelSection).getByText(model)).toBeInTheDocument();

    await user.click(within(details).getByRole("button", { name: "打开语音识别 ASR 实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const lab = screen.getByRole("main", { name: "语音识别 ASR 实验室" });
    expect(within(lab).getByRole("region", { name: "ASR 逐步可视化" })).toBeInTheDocument();
    await user.click(within(lab).getByRole("button", { name: "5. 注意力 Encoder–Decoder" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(lab).getByRole("region", { name: "注意力 ASR 图解" })).toBeInTheDocument();
    expect(within(lab).queryByRole("list", { name: "语音识别 ASR 图解流程" })).not.toBeInTheDocument();
    expect(within(lab).getByRole("navigation", { name: "AI 实验室章节" }).querySelector("a"))
      .toHaveAttribute("href", "#ai-source");
    await user.click(within(lab).getByRole("button", { name: "1. 声学特征" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(lab).getByText(/每帧取 400 个样本，每次移动 160 个样本/)).toBeInTheDocument();
    expect(within(lab).queryByRole("heading", { name: "工程技术剖面" })).not.toBeInTheDocument();
    expect(within(lab).queryByRole("button", { name: "流式字幕" })).not.toBeInTheDocument();
  });

  it("introduces the overall AI audio technical flow before specific AI tasks", async () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /AI 音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /AI 音频总流程/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "AI 音频总流程" });
    expect(within(details).getByRole("heading", { name: "AI 如何处理声音" })).toBeInTheDocument();
    const taskMap = within(details).getByRole("list", { name: "任务总览流程" });
    expect(taskMap).toHaveTextContent("文字、事件标签");
    expect(within(details).getByRole("heading", { name: "训练会更新权重" })).toBeInTheDocument();
    expect(within(details).getByRole("list", { name: "语音助手工程链路" })).toBeInTheDocument();
    await user.click(within(details).getByText("FFT / STFT / Mel / MFCC", { selector: "summary" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(details).queryByRole("button", { name: "打开 AI 音频总流程实验室" })).not.toBeInTheDocument();
    expect(categories.find(category => category.id === "ai")!.topics[0].detail.lab).toBeUndefined();
    await user.click(within(details).getByRole("button", { name: "生成声音" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(taskMap).toHaveTextContent("文字、音色或音乐条件");
    await user.click(within(details).getByRole("button", { name: "压缩声音" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(taskMap).toHaveTextContent("量化为离散索引并封装");
    await user.click(within(details).getByRole("button", { name: "改善声音" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(taskMap).toHaveTextContent("重建增强 PCM");
    await user.click(within(details).getByRole("button", { name: "识别内容" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(details).getByRole("button", { name: "进入 ASR" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const asr = screen.getByRole("main", { name: "语音识别 ASR" });
    await user.click(within(asr).getByRole("button", { name: "打开语音识别 ASR 实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: "语音识别 ASR 实验室" })).toBeInTheDocument();
    expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    scroll.mockRestore();
  });

  it("explains neural audio coding models separately from traditional codecs", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /AI 音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /AI 音频编码/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "AI 音频编码" });
    await user.click(within(details).getByText("进阶阅读", { selector: "summary" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const modelSection = within(details).getByRole("region", { name: "经典与补充方案" });
    for (const model of ["SoundStream", "EnCodec", "Lyra", "codec token / neural codec language model"]) expect(within(modelSection).getByText(model)).toBeInTheDocument();
    await user.click(within(details).getByRole("button", { name: "打开 AI 音频编码实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const lab = screen.getByRole("main", { name: "AI 音频编码实验室" });
    expect(within(lab).getByText("R = Ftoken · Q · ceil(log2(K)) bit/s")).toBeInTheDocument();
    expect(within(lab).getByRole("heading", { name: "量化与码率例子" })).toBeInTheDocument();
    expect(within(lab).queryByRole("region", { name: "经典与补充方案" })).not.toBeInTheDocument();
  });

  it.each([
    ["语音合成 TTS", "打开语音合成 TTS 实验室", "语音合成 TTS 实验室", "Tmel ≈ Σᵢ dᵢ", "MOS/CMOS"],
    ["音频生成", "打开音频生成实验室", "音频生成实验室", "LAR = -Σₜ log P(zₜ | z<t, c)", "FAD"],
    ["AI 音频增强", "打开 AI 音频增强实验室", "AI 音频增强实验室", "Ŝ(t,f) = Mθ(t,f) · Y(t,f)", "SI-SDR 提升"]
  ])("adds task-specific engineering depth to %s", async (topic, openLabel, labName, equation, metric) => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(within(screen.getByRole("region", { name: "知识分类" })).getByRole("button", { name: /AI 音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: new RegExp(topic) }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const details = screen.getByRole("main", { name: topic });
    await user.click(within(details).getByText("进阶阅读", { selector: "summary" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(details).getByRole("heading", { name: "工程技术剖面" })).toBeInTheDocument();
    expect(within(details).getAllByText(equation).length).toBeGreaterThan(0);
    expect(within(details).getAllByText(new RegExp(metric)).length).toBeGreaterThan(0);
    await user.click(within(details).getByRole("button", { name: openLabel }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const lab = screen.getByRole("main", { name: labName });
    expect(within(lab).queryByRole("heading", { name: "工程技术剖面" })).not.toBeInTheDocument();
    if (topic === "AI 音频增强") {
      expect(within(lab).queryByRole("heading", { name: "基本原理" })).not.toBeInTheDocument();
      expect(within(lab).getByRole("navigation", { name: "AI 实验室章节" }).querySelector("a"))
        .toHaveAttribute("href", "#ai-source");
    }
    if (topic === "语音合成 TTS") {
      expect(within(lab).getByRole("region", { name: "TTS 逐步可视化" })).toBeInTheDocument();
      expect(within(lab).queryByRole("heading", { name: "基本原理" })).not.toBeInTheDocument();
      await user.click(within(lab).getByRole("button", { name: "2. 时长与对齐" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(within(lab).getByTestId("tts-duration-total")).toHaveTextContent("97");
    }
    if (topic === "音频生成") {
      expect(within(lab).getByRole("region", { name: "音频生成逐步可视化" })).toBeInTheDocument();
      expect(within(lab).queryByRole("heading", { name: "基本原理" })).not.toBeInTheDocument();
      await user.click(within(lab).getByRole("button", { name: "3. 模型怎样生成" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(within(lab).getByRole("button", { name: "ACE-Step 1.5 · 2026" })).toBeInTheDocument();
      expect(within(lab).getByTestId("generation-iteration")).toHaveTextContent("k = 0/8");
      await user.click(within(lab).getByRole("button", { name: "Stable Audio 3 Medium · 2026" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(within(lab).queryByRole("slider")).not.toBeInTheDocument();
      expect(within(lab).getByText("Ping-pong sampling")).toBeInTheDocument();
    }
  });

  it("switches conferencing and communication between practical scenarios", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /应用场景/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /会议与通信/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "会议与通信" });
    expect(within(details).queryByRole("button", { name: "打开会议与通信实验室" })).not.toBeInTheDocument();
    expect(details).toBeInTheDocument();
    expect(within(details).getByText(/个人终端、多人会议室、弱网会议和实时字幕/)).toBeInTheDocument();
    expect(within(details).getByText(/环境、信号链、症状、可观察指标/)).toBeInTheDocument();
    expect(within(details).getByText(/声学问题、网络问题和字幕旁路延迟/)).toBeInTheDocument();
    const lab = within(details).getByRole("region", { name: "会议场景对比" });
    expect(screen.getAllByRole("main")).toHaveLength(1);
    const personalDevice = within(lab).getByRole("button", { name: "个人终端" });
    const meetingRoom = within(lab).getByRole("button", { name: "多人会议室" });
    const poorNetwork = within(lab).getByRole("button", { name: "弱网会议" });
    const liveCaptions = within(lab).getByRole("button", { name: "实时字幕" });

    expect(personalDevice).toHaveAttribute("aria-pressed", "true");
    expect(meetingRoom).toHaveAttribute("aria-pressed", "false");
    expect(poorNetwork).toHaveAttribute("aria-pressed", "false");
    expect(liveCaptions).toHaveAttribute("aria-pressed", "false");
    const sceneScrollRegion = within(lab).getByRole("region", { name: "会议场景图滚动区域" });
    expect(sceneScrollRegion).toHaveAttribute("tabindex", "0");
    const personalScene = within(lab).getByRole("img", { name: "个人终端会议场景图" });
    expect(personalScene).toBeInTheDocument();
    expect(personalScene).toHaveAccessibleDescription(/播放参考信号进入 AEC/);
    expect(within(lab).getByText("ERLE")).toBeInTheDocument();
    expect(within(lab).getByText("端到端延迟")).toBeInTheDocument();

    await user.click(meetingRoom);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(meetingRoom).toHaveAttribute("aria-pressed", "true");
    expect(personalDevice).toHaveAttribute("aria-pressed", "false");
    expect(within(lab).getByRole("img", { name: "多人会议室场景图" })).toBeInTheDocument();
    expect(within(lab).queryByRole("img", { name: "个人终端会议场景图" })).not.toBeInTheDocument();
    expect(within(lab).getByText("麦克风阵列")).toBeInTheDocument();
    expect(within(lab).getByText("多人发言处理")).toBeInTheDocument();
    expect(within(lab).getByText("混响时间")).toBeInTheDocument();
    expect(within(lab).queryByText("耳机模式")).not.toBeInTheDocument();

    await user.click(poorNetwork);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(poorNetwork).toHaveAttribute("aria-pressed", "true");
    expect(meetingRoom).toHaveAttribute("aria-pressed", "false");
    const networkScene = within(lab).getByRole("img", { name: "弱网会议场景图" });
    expect(networkScene).toHaveAccessibleDescription(/RTP 包.*自适应抖动缓冲.*FEC.*PLC.*播放/);
    expect(within(lab).queryByRole("img", { name: "多人会议室场景图" })).not.toBeInTheDocument();
    expect(within(lab).getByText("Jitter Buffer")).toBeInTheDocument();
    expect(within(lab).getByText("PLC")).toBeInTheDocument();
    expect(within(lab).getByText("丢包率")).toBeInTheDocument();
    expect(within(lab).getByText("自适应码率")).toBeInTheDocument();
    expect(within(lab).getByText("RTT")).toBeInTheDocument();
    expect(within(lab).getByText("播放缓冲深度")).toBeInTheDocument();
    const scenarioChain = within(lab).getByRole("region", { name: "场景链路" });
    expect(within(scenarioChain).getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent)).toEqual([
      "Opus / 自适应码率",
      "RTP 包",
      "自适应抖动缓冲",
      "FEC / PLC 解码决策",
      "连续播放"
    ]);

    await user.click(liveCaptions);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(liveCaptions).toHaveAttribute("aria-pressed", "true");
    expect(poorNetwork).toHaveAttribute("aria-pressed", "false");
    const captionsScene = within(lab).getByRole("img", { name: "实时字幕会议场景图" });
    expect(captionsScene).toHaveAccessibleDescription(/流式 ASR.*增量字幕.*字幕界面.*可选翻译分支/);
    expect(captionsScene.querySelector('[data-caption-route="direct-asr-to-captions"]')).toBeInTheDocument();
    expect(captionsScene.querySelector('[data-caption-route="optional-translation"]')).toBeInTheDocument();
    expect(within(lab).queryByRole("img", { name: "弱网会议场景图" })).not.toBeInTheDocument();
    expect(within(lab).getByText("首字延迟")).toBeInTheDocument();
    expect(within(lab).getByText("端点检测")).toBeInTheDocument();
    expect(within(lab).getByText("最终结果延迟")).toBeInTheDocument();
    expect(within(scenarioChain).getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent)).toEqual([
      "增强后 PCM",
      "流式 ASR",
      "增量字幕",
      "字幕界面"
    ]);
    expect(within(scenarioChain).getByRole("group", { name: "可选翻译分支" })).toHaveTextContent("可绕过直接字幕路径");
    for (const label of ["流式 ASR", "增量字幕", "字幕界面"]) {
      expect(within(scenarioChain).getByRole("heading", { name: label }).closest("article")).toHaveClass("recognition");
    }
  });

  it("labels conferencing and communication scenarios in English", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const categoriesRegion = screen.getByRole("region", { name: "Knowledge Areas" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /Applications/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /Conferencing and Communication/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "Conferencing and Communication" });
    expect(within(details).queryByRole("button", { name: "Open conferencing and communication lab" })).not.toBeInTheDocument();
    const lab = within(details).getByRole("region", { name: "Meeting scenario comparison" });
    expect(within(lab).getByRole("button", { name: "Personal device" })).toBeInTheDocument();
    expect(within(lab).getByRole("button", { name: "Meeting room" })).toBeInTheDocument();
    expect(within(lab).getByRole("button", { name: "Poor network" })).toBeInTheDocument();
    expect(within(lab).getByRole("button", { name: "Live captions" })).toBeInTheDocument();

    render(<MeetingScenarioGuide language="en" />);
    const personalScenes = screen.getAllByRole("img", { name: "Personal device meeting scene diagram" });
    expect(personalScenes).toHaveLength(2);
    expect(personalScenes[0]).toHaveAccessibleDescription(/render reference enters AEC/i);
    const markerIds = personalScenes.map((scene) => scene.querySelector("marker")?.id);
    expect(new Set(markerIds).size).toBe(2);
    personalScenes.forEach((scene, index) => {
      expect(scene.querySelector("[marker-end]")).toHaveAttribute("marker-end", `url(#${markerIds[index]})`);
    });
  });

  it("expands in-car acoustics with cabin component layout and acoustic processing lab", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /应用场景/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /车载声学/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "车载声学" });
    expect(within(details).getByText(/采集与定位、语音理解、回放与空间渲染、噪声控制/)).toBeInTheDocument();
    expect(within(details).getByText(/ANC \/ RNC 是闭环低频噪声控制/)).toBeInTheDocument();
    expect(within(details).getByRole("button", { name: "打开车载声学实验室" })).toBeInTheDocument();

    await user.click(within(details).getByRole("button", { name: "打开车载声学实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const lab = screen.getByRole("main", { name: "车载声学实验室" });
    expect(within(lab).getByRole("heading", { name: "车载声学实验室" })).toBeInTheDocument();
    const layoutModule = within(lab).getByRole("button", { name: "整车布局" });
    const voiceModule = within(lab).getByRole("button", { name: "语音交互" });
    const localizationModule = within(lab).getByRole("button", { name: "声源定位" });
    const spatialAudioModule = within(lab).getByRole("button", { name: "空间音频" });
    const noiseCancellationModule = within(lab).getByRole("button", { name: "ANC / RNC" });

    expect(layoutModule).toHaveAttribute("aria-pressed", "true");
    expect(voiceModule).toHaveAttribute("aria-pressed", "false");
    expect(localizationModule).toBeInTheDocument();
    expect(spatialAudioModule).toBeInTheDocument();
    expect(noiseCancellationModule).toBeInTheDocument();

    await within(lab).findByTestId("car-cabin-fallback");
    const cabinImage = within(lab).getByRole("img", { name: "车载声学座舱部件位置图" });
    expect(cabinImage).toBeInTheDocument();
    const figure = cabinImage.closest("figure");
    expect(figure).not.toBeNull();
    const scrollRegion = within(figure!).getByRole("region", { name: "可水平滚动的座舱部件图" });
    const diagramCaption = figure!.querySelector("figcaption");
    expect(scrollRegion).toContainElement(cabinImage);
    expect(scrollRegion).not.toContainElement(diagramCaption);
    expect(diagramCaption?.parentElement).toBe(figure);
    expect(scrollRegion).toHaveAttribute("tabindex", "0");
    type OverlayModule = "layout" | "voice" | "localization" | "spatial" | "anc";
    const expectActiveOverlay = (activeModule: OverlayModule) => {
      const overlays = cabinImage.querySelectorAll("[data-module]");
      expect(cabinImage).toHaveAttribute("data-active-module", activeModule);
      expect(overlays).toHaveLength(1);
      expect(overlays[0]).toHaveAttribute("data-module", activeModule);
    };
    expectActiveOverlay("layout");
    expect(within(cabinImage).getByText("顶灯麦克风阵列")).toBeInTheDocument();
    expect(within(cabinImage).getByText("门板扬声器")).toBeInTheDocument();
    expect(within(cabinImage).getByText("中置扬声器")).toBeInTheDocument();
    expect(within(cabinImage).getByText("ANC 误差麦")).toBeInTheDocument();
    expect(within(cabinImage).getByText("车头")).toBeInTheDocument();
    expect(within(cabinImage).getByText("车尾")).toBeInTheDocument();
    expect(within(lab).getByRole("heading", { name: "整车声学布局" })).toBeInTheDocument();
    const legend = within(lab).getByRole("region", { name: "车载声学图例" });
    expect(within(legend).getByText("语音麦克风")).toBeInTheDocument();
    expect(within(legend).getByText("ANC 误差麦")).toBeInTheDocument();
    expect(within(legend).getByText("扬声器")).toBeInTheDocument();
    expect(within(legend).getByText("外部噪声源")).toBeInTheDocument();
    const legendLabels = ["语音麦克风", "ANC 误差麦", "扬声器", "外部噪声源"] as const;
    const expectLegendRelevance = (relevantLabels: readonly (typeof legendLabels)[number][]) => {
      const relevantItems = within(legend).getAllByRole("listitem", { name: / - 当前模块相关$/ });
      expect(relevantItems).toHaveLength(relevantLabels.length);

      for (const label of legendLabels) {
        const isRelevant = relevantLabels.includes(label);
        const status = isRelevant ? "当前模块相关" : "当前模块不相关";
        const item = within(legend).getByRole("listitem", { name: `${label} - ${status}` });
        expect(within(item).getByText(label)).toBeInTheDocument();
      }
    };
    expectLegendRelevance(legendLabels);

    await user.click(voiceModule);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expectActiveOverlay("voice");
    expect(voiceModule).toHaveAttribute("aria-pressed", "true");
    expect(layoutModule).toHaveAttribute("aria-pressed", "false");
    expect(within(lab).queryByRole("heading", { name: "整车声学布局" })).not.toBeInTheDocument();
    expect(within(lab).getByRole("heading", { name: "从一句话到车辆动作" })).toBeInTheDocument();
    expect(within(lab).getByText(/AEC.*降噪.*波束形成/)).toBeInTheDocument();
    expect(
      within(lab).getByText("驾驶员可以调节空调；后排乘客通常只能控制自己的娱乐区域。"),
    ).toBeInTheDocument();
    expectLegendRelevance(["语音麦克风", "扬声器"]);

    await user.click(localizationModule);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expectActiveOverlay("localization");
    expect(localizationModule).toHaveAttribute("aria-pressed", "true");
    expect(voiceModule).toHaveAttribute("aria-pressed", "false");
    expect(within(lab).queryByRole("heading", { name: "从一句话到车辆动作" })).not.toBeInTheDocument();
    expect(within(lab).getByText("Δt = d sin(θ) / c")).toBeInTheDocument();
    expect(within(lab).getByText(/定位负责判断方向/)).toBeInTheDocument();
    expect(within(lab).getByText(/波束形成负责增强目标方向/)).toBeInTheDocument();
    expectLegendRelevance(["语音麦克风"]);

    await user.click(spatialAudioModule);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expectActiveOverlay("spatial");
    expect(spatialAudioModule).toHaveAttribute("aria-pressed", "true");
    expect(localizationModule).toHaveAttribute("aria-pressed", "false");
    expect(within(lab).queryByText("Δt = d sin(θ) / c")).not.toBeInTheDocument();
    expect(within(lab).getByRole("heading", { name: "让每类声音出现在合适方向" })).toBeInTheDocument();
    expect(within(lab).getByText(/安全告警优先于娱乐声场/)).toBeInTheDocument();
    expectLegendRelevance(["扬声器"]);

    await user.click(noiseCancellationModule);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expectActiveOverlay("anc");
    expect(noiseCancellationModule).toHaveAttribute("aria-pressed", "true");
    expect(spatialAudioModule).toHaveAttribute("aria-pressed", "false");
    expect(within(lab).queryByRole("heading", { name: "让每类声音出现在合适方向" })).not.toBeInTheDocument();
    expect(within(lab).getByRole("heading", { name: "用闭环控制削弱稳定低频噪声" })).toBeInTheDocument();
    expect(
      within(lab).getByText("参考信号 -> ANC 控制器 -> 扬声器反相信号 -> 座舱残余噪声 -> 误差麦反馈"),
    ).toBeInTheDocument();
    expectLegendRelevance(["ANC 误差麦", "扬声器", "外部噪声源"]);
  });

  it("keeps the English in-car acoustics legend and module explanations complete", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const categoriesRegion = screen.getByRole("region", { name: "Knowledge Areas" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /Applications/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /In-Car Acoustics/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "In-Car Acoustics" });
    await user.click(within(details).getByRole("button", { name: "Open in-car acoustics lab" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const lab = screen.getByRole("main", { name: "In-Car Acoustics Lab" });
    await within(lab).findByTestId("car-cabin-fallback");
    const legend = within(lab).getByRole("region", { name: "Automotive acoustics legend" });
    expect(within(legend).getByText("Voice mic")).toBeInTheDocument();
    expect(within(legend).getByText("ANC error mic")).toBeInTheDocument();
    expect(within(legend).getByText("Speaker")).toBeInTheDocument();
    expect(within(legend).getByText("External noise source")).toBeInTheDocument();
    expect(within(lab).getByRole("heading", { name: "Whole-vehicle acoustic layout" })).toBeInTheDocument();

    const expectedModules = [
      ["Whole-car layout", "Whole-vehicle acoustic layout"],
      ["Voice interaction", "From speech to a permitted vehicle action"],
      ["Source localization", "Estimate the speaking seat zone from channel time differences"],
      ["Spatial audio", "Place each sound in a useful direction"],
      ["ANC / RNC", "Reduce steady low-frequency noise with closed-loop control"],
    ] as const;

    for (const [control, heading] of expectedModules) {
      await user.click(within(lab).getByRole("button", { name: control }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(within(lab).getByRole("heading", { name: heading })).toBeInTheDocument();
    }

    expect(within(lab).getByText(/Suspension or body accelerometers provide vibration references/)).toBeInTheDocument();

    await user.click(within(lab).getByRole("button", { name: "Voice interaction" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(
      within(lab).getByText(
        "The driver may adjust climate controls, while rear passengers are usually limited to their own entertainment zone.",
      ),
    ).toBeInTheDocument();
  });

  it("keeps IoT flows and troubleshooting in the article without a separate lab", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /应用场景/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /IoT 与内容创作/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "IoT 与内容创作" });
    expect(within(details).getByText(/IoT 音频更像一个长期待机的边缘感知系统/)).toBeInTheDocument();
    expect(within(details).getByText(/内容创作音频更像一条可反复编辑和交付的生产流水线/)).toBeInTheDocument();
    expect(within(details).queryByRole("button", { name: "打开 IoT 与内容创作实验室" })).not.toBeInTheDocument();
    expect(details.querySelectorAll(".application-path")).toHaveLength(2);
    expect(within(details).getByRole("list", { name: "IoT：感知与设备控制" })).toBeInTheDocument();
    expect(within(details).getByRole("list", { name: "内容创作：录音与成品交付" })).toBeInTheDocument();
    expect(details.querySelectorAll(".application-product")).toHaveLength(2);
    expect(screen.getAllByRole("main")).toHaveLength(1);
    const lab = within(details).getByRole("region", { name: "典型问题诊断" });
    expect(within(lab).getByRole("heading", { name: "典型问题诊断" })).toBeInTheDocument();
    expect(within(lab).getByText("误唤醒")).toBeInTheDocument();
    expect(within(lab).getByText("直播声音忽大忽小")).toBeInTheDocument();
    expect(within(lab).getByText("AI 配音不自然")).toBeInTheDocument();
  });

  it("searches across visible knowledge topics", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.type(screen.getByRole("searchbox", { name: "搜索知识点" }), "FFT");

    const topicGrid = screen.getByTestId("topic-grid");
    expect(within(topicGrid).getByText("基础信号处理")).toBeInTheDocument();
    expect(within(topicGrid).getAllByText(/FFT \/ STFT/).length).toBeGreaterThan(0);
    expect(within(topicGrid).queryByText("语音识别 ASR")).not.toBeInTheDocument();
  });

  it("opens the audio units guide directly from its card", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频基础/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const topicGrid = screen.getByTestId("topic-grid");
    expect(within(topicGrid).getByText("声音与音频单位")).toBeInTheDocument();
    expect(within(topicGrid).getByText(/dBSPL、dBFS、dBu、dBV、LUFS/)).toBeInTheDocument();

    await user.click(within(topicGrid).getByRole("button", { name: /声音与音频单位/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "声音与音频单位" });
    expect(
      within(details).getByRole("button", { name: "打开声音与音频单位实验室" })
    ).toBeInTheDocument();


    expect(screen.getByRole("main", { name: "声音与音频单位" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "同一个 dB，不同的参考点" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "常见单位词典" })).toBeInTheDocument();
    expect(screen.getByText(/不能把 -6 dBFS 直接换成 94 dBSPL/)).toBeInTheDocument();
  });

  it("opens the sound and audio units lab with reference points and conversions", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频基础/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /声音与音频单位/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "声音与音频单位" })).getByRole("button", {
        name: "打开声音与音频单位实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "声音与音频单位实验室" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回详细内容" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回知识库" })).toBeInTheDocument();
    const diagram = screen.getByRole("img", { name: "声音与音频单位参考关系图" });
    expect(within(diagram).getAllByText("dBSPL").length).toBeGreaterThan(0);
    expect(within(diagram).getByText("20 uPa")).toBeInTheDocument();
    expect(within(diagram).getAllByText("dBFS").length).toBeGreaterThan(0);
    expect(within(diagram).getByText("0 dBFS 满刻度")).toBeInTheDocument();
    expect(screen.getByText(/不能把 -6 dBFS 直接换成 94 dBSPL/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "返回详细内容" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByText(/\+4 dBu 约等于 1.228 Vrms/)).toBeInTheDocument();
    expect(screen.getByText("48 kHz 下，480 samples 对应 10 ms；这是数字延迟，不是声压。")).toBeInTheDocument();
  });

  it("calculates audio unit conversions and distance SPL loss from user input", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频基础/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /声音与音频单位/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "声音与音频单位" })).getByRole("button", {
        name: "打开声音与音频单位实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const converter = screen.getByRole("region", { name: "自动换算器" });
    const valueInput = within(converter).getByRole("spinbutton", { name: "输入数值" });
    const unitSelect = within(converter).getByRole("combobox", { name: "源单位" });

    await user.clear(valueInput);
    await user.type(valueInput, "94");
    await user.selectOptions(unitSelect, "dBSPL");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(within(converter).getByText("dBSPL：94.00 dBSPL")).toBeInTheDocument();
    expect(within(converter).getByText("Pa：1.002 Pa")).toBeInTheDocument();
    expect(within(converter).getByText("uPa：1,002,374 uPa")).toBeInTheDocument();
    expect(within(converter).getByText(/dBSPL 与 dBFS\/dBu\/dBV 不能无校准直接互转/)).toBeInTheDocument();

    await user.selectOptions(unitSelect, "dBu");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.clear(valueInput);
    await user.type(valueInput, "4");

    expect(within(converter).getByText("dBu：4.00 dBu")).toBeInTheDocument();
    expect(within(converter).getByText("dBV：1.79 dBV")).toBeInTheDocument();
    expect(within(converter).getByText("Vrms：1.228 Vrms")).toBeInTheDocument();
    expect(within(converter).getByText("mVrms：1,228 mVrms")).toBeInTheDocument();

    await user.clear(valueInput);
    await user.type(valueInput, "abc");
    expect(within(converter).getByText("请输入有效数字。")).toBeInTheDocument();

    const distanceCalculator = screen.getByRole("region", { name: "距离声压衰减计算器" });
    expect(within(distanceCalculator).getByText("1 m：94.0 dBSPL")).toBeInTheDocument();
    expect(within(distanceCalculator).getByText("2 m：88.0 dBSPL")).toBeInTheDocument();
    expect(within(distanceCalculator).getByText("4 m：82.0 dBSPL")).toBeInTheDocument();
    expect(within(distanceCalculator).getByText(/距离翻倍约 -6 dB/)).toBeInTheDocument();
    expect(within(distanceCalculator).getByText(/理想自由场、点声源、无墙面反射/)).toBeInTheDocument();

    const startSpl = within(distanceCalculator).getByRole("spinbutton", { name: "初始声压级" });
    const startDistance = within(distanceCalculator).getByRole("spinbutton", { name: "初始距离" });
    await user.clear(startSpl);
    await user.type(startSpl, "100");
    await user.clear(startDistance);
    await user.type(startDistance, "2");

    expect(within(distanceCalculator).getByText("1 m：106.0 dBSPL")).toBeInTheDocument();
    expect(within(distanceCalculator).getByText("2 m：100.0 dBSPL")).toBeInTheDocument();
    expect(within(distanceCalculator).getByText("4 m：94.0 dBSPL")).toBeInTheDocument();
  });

  it("expands core signal processing knowledge with traditional DSP fundamentals", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /传统算法/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /基础信号处理/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "基础信号处理" });
    expect(within(details).getByText(/传统 DSP 的基础入口/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "一段 PCM 的三类任务" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "不要把所有 DSP 都画成 FFT 链路" })).toBeInTheDocument();
    expect(within(details).getByText(/许多 FIR、IIR、EQ 和动态处理可直接逐样本或逐帧运行/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "时间域" })).toBeInTheDocument();
    expect(within(details).getByText(/波形、周期、瞬态、包络/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "频率域" })).toBeInTheDocument();
    expect(within(details).getByText(/Δf = fs\/NFFT/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "STFT 分帧" })).toBeInTheDocument();
    expect(within(details).getByText(/hop size 控制相邻帧的时间间隔和计算量/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "滤波器" })).toBeInTheDocument();
    expect(within(details).getByText(/FIR 和 IIR/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "参数 EQ" })).toBeInTheDocument();
    expect(within(details).getByText(/gain、frequency、Q/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "动态处理" })).toBeInTheDocument();
    expect(within(details).getAllByText(/threshold、ratio、attack、release/).length).toBeGreaterThan(0);
    expect(within(details).getByRole("list", { name: "分析路径" })).toBeInTheDocument();
    expect(within(details).getByText(/已削波的数据不能靠限幅恢复/)).toBeInTheDocument();
    expect(within(details).getByRole("button", { name: "打开基础信号处理实验室" })).toBeInTheDocument();
  });

  it("expands speech enhancement with SoC SDK style processing flow", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /传统算法/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /语音增强/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "语音增强" });
    expect(within(details).getByText(/低延迟 PCM 处理链/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "从麦克风到 ASR 的典型流程" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "每个模块负责什么" })).toBeInTheDocument();
    expect(within(details).getAllByRole("heading", { name: "AEC 回声消除" })).toHaveLength(2);
    expect(within(details).getAllByText(/播放回采参考/).length).toBeGreaterThan(0);
    expect(within(details).getAllByRole("heading", { name: "NS / ANR 降噪" })).toHaveLength(2);
    expect(within(details).getByRole("heading", { name: "AGC 自动增益" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "多麦波束成形" })).toBeInTheDocument();
    expect(within(details).getByText(/Mic \/ PDM \/ I2S -> AI 驱动环形 buffer/)).toBeInTheDocument();
    expect(within(details).getByText(/AEC 需要播放侧 AO\/Mixer 的 reference buffer/)).toBeInTheDocument();
    expect(within(details).getByText(/波束成形\/DOA（多麦）-> AEC -> NS\/ANR -> 去混响 -> AGC\/Limiter/)).toBeInTheDocument();
    expect(within(details).getByText(/瑞芯微常见 AI\/AO\/AENC\/ADEC\/VQE/)).toBeInTheDocument();
    expect(within(details).queryByRole("heading", { name: "处理流程图" })).not.toBeInTheDocument();
    expect(within(details).queryByRole("img", { name: "语音增强 SDK 处理流程图" })).not.toBeInTheDocument();
    expect(within(details).queryByText(/VAD/)).not.toBeInTheDocument();
    expect(within(details).getByRole("button", { name: "打开语音增强实验室" })).toBeInTheDocument();
  });

  it("does not show the removed audio programming and plugin topic", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频软件/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.queryByRole("button", { name: /音频编程与插件开发/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Audio Programming and Plugin Development/)).not.toBeInTheDocument();
  });

  it("opens the ALSA framework lab with live PCM, buffer, and XRUN teaching controls", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频软件/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const topicGrid = screen.getByTestId("topic-grid");
    const cardNames = within(topicGrid).getAllByRole("button").map((button) => button.textContent ?? "");
    expect(cardNames.findIndex((name) => name.includes("系统音频架构"))).toBeLessThan(
      cardNames.findIndex((name) => name.includes("ALSA 框架")),
    );
    expect(cardNames.findIndex((name) => name.includes("ALSA 框架"))).toBeLessThan(
      cardNames.findIndex((name) => name.includes("实时音频处理")),
    );

    await user.click(within(topicGrid).getByRole("button", { name: /ALSA 框架/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const page = screen.getByRole("main", { name: "ALSA 框架" });
    expect(within(page).getByRole("heading", { name: "card / device / subdevice" })).toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "Linux ALSA 分层框架" })).toBeInTheDocument();
    expect(within(page).getAllByText(/录音方向相反/).length).toBeGreaterThan(0);
    const framework = within(page).getByRole("img", { name: "Linux ALSA 分层框架图" });
    expect(framework).toHaveTextContent("alsa-lib");
    expect(framework).toHaveTextContent("ALSA Core");
    expect(framework).toHaveTextContent("嵌入式 ASoC");
    expect(within(page).getByText(/后者是可选上层服务/)).toBeInTheDocument();
    await user.click(within(page).getByRole("button", { name: "打开 ALSA 框架实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const lab = screen.getByRole("main", { name: "ALSA 框架实验室" });
    expect(within(lab).getByRole("heading", { name: "ALSA 框架实验室" })).toBeInTheDocument();
    expect(within(lab).queryByRole("img", { name: "Linux ALSA 分层框架图" })).not.toBeInTheDocument();
    const playback = within(lab).getByRole("button", { name: "PCM 播放" });
    const capture = within(lab).getByRole("button", { name: "PCM 录音" });
    const command = within(lab).getByTestId("alsa-command");
    expect(playback).toHaveAttribute("aria-pressed", "true");
    expect(capture).toHaveAttribute("aria-pressed", "false");
    expect(command).toHaveTextContent(/^aplay .*S16_LE/);

    await user.click(capture);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(capture).toHaveAttribute("aria-pressed", "true");
    expect(playback).toHaveAttribute("aria-pressed", "false");
    expect(command).toHaveTextContent(/^arecord .*S16_LE/);
    expect(command).toHaveTextContent("-t raw");

    await user.selectOptions(within(lab).getByRole("combobox", { name: "采样率" }), "48000");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.selectOptions(within(lab).getByRole("combobox", { name: "位深" }), "24");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.selectOptions(within(lab).getByRole("combobox", { name: "period frames" }), "256");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.selectOptions(within(lab).getByRole("combobox", { name: "period count" }), "4");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(command).toHaveTextContent(/S24_3LE/);
    expect(within(lab).getByText("period 5.33 ms")).toBeInTheDocument();
    expect(within(lab).getByText("buffer 21.33 ms")).toBeInTheDocument();
    expect(within(lab).getByText("187.50 periods/s")).toBeInTheDocument();
    expect(within(lab).getByText("288,000 B/s")).toBeInTheDocument();
    await user.click(within(lab).getByRole("button", { name: "缓冲与延迟" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const bufferDiagram = within(lab).getByRole("img", { name: "ALSA 环形 buffer" });
    expect(bufferDiagram.querySelectorAll("[data-period-index]")).toHaveLength(4);
    const unread = within(lab).getByRole("slider", { name: "未读帧数" });
    const readPointer = within(lab).getByRole("slider", { name: "读指针位置" });
    fireEvent.change(unread, { target: { value: "1024" } });
    expect(bufferDiagram).toHaveTextContent("1024 frames");
    expect(lab.querySelector(".alsa-buffer-stats")).toHaveTextContent("可读采集帧1024硬件可写空间0");
    fireEvent.change(unread, { target: { value: "512" } });
    fireEvent.change(readPointer, { target: { value: "256" } });
    expect(unread).toHaveValue("256");
    expect(lab.querySelector(".alsa-buffer-period-used")).toHaveAttribute("transform", "rotate(0 310 210)");
    await user.selectOptions(within(lab).getByRole("combobox", { name: "period frames" }), "64");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(readPointer).toHaveValue("0");
    expect(unread).toHaveValue("256");
    fireEvent.change(unread, { target: { value: "0" } });
    expect(lab.querySelector(".alsa-buffer-stats")).toHaveTextContent("可读采集帧0硬件可写空间256");
    await user.click(playback);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(within(lab).getByRole("button", { name: "缓冲与延迟" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(lab.querySelector(".alsa-buffer-stats")).toHaveTextContent("排队待播放0应用可写空间256");

    await user.click(within(lab).getByRole("button", { name: "XRUN 排查" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const xrunPanel = within(lab).getByRole("region", { name: "XRUN 排查" });
    expect(within(xrunPanel).getByRole("heading", { name: "XRUN 排查" })).toBeInTheDocument();
    expect(within(xrunPanel).getByText(/underrun/)).toBeInTheDocument();
    expect(within(xrunPanel).getByText(/overrun/)).toBeInTheDocument();
    expect(within(xrunPanel).getByText(/调用 snd_pcm_prepare/)).toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: "ALSA Framework Lab" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Linux ALSA layered framework diagram" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "PCM Playback" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "XRUN Troubleshooting" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "ALSA Framework Lab" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back to detailed content" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("img", { name: "Linux ALSA layered framework diagram" })).toBeInTheDocument();
  });

  it("expands spatial audio with localization cues and rendering concepts", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /传统算法/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /空间音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "空间音频" });
    expect(within(details).getByText(/不是单一格式，而是一套从内容制作、空间编码、渲染到播放设备的完整链路/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "从声源到空间声场" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "耳机与扬声器是两条输出路径" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "ITD 到达时间差" })).toBeInTheDocument();
    expect(within(details).getByText(/声源在左侧时通常先到左耳/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "ILD 声级差" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "HRTF \/ HRIR" })).toBeInTheDocument();
    expect(within(details).getByText(/方向的 HRIR 做卷积/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "双耳渲染" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "环绕声与声道床" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "对象音频" })).toBeInTheDocument();
    expect(within(details).getByText(/声音内容和空间元数据分开/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "Ambisonics" })).toBeInTheDocument();
    expect(within(details).getAllByText(/球面声场/).length).toBeGreaterThan(0);
    expect(within(details).getByRole("heading", { name: "头部追踪" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "距离感与房间反射" })).toBeInTheDocument();
    expect(within(details).getByText(/声源固定在外部世界/)).toBeInTheDocument();
    expect(within(details).getByText(/空间音频和语音增强里的波束成形方向相反/)).toBeInTheDocument();
    expect(within(details).getByText(/简单把左右声道拉宽、加一点混响或做左右声道延迟/)).toBeInTheDocument();
    expect(within(details).getByRole("button", { name: "打开空间音频实验室" })).toBeInTheDocument();
  });

  it("opens the spatial audio lab with interactive source and head tracking controls", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /传统算法/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /空间音频/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "空间音频" })).getByRole("button", {
        name: "打开空间音频实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "空间音频实验室" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回详细内容" })).toBeInTheDocument();
    const lab = screen.getByRole("region", { name: "空间音频实验台" });
    expect(within(lab).getByRole("img", { name: "空间音频声源定位图" })).toBeInTheDocument();
    expect(within(lab).getByRole("img", { name: "房间反射时间响应图" })).toBeInTheDocument();
    await user.click(within(lab).getByText("原理与渲染流程"));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(lab).getByRole("list", { name: "空间音频渲染流程" })).toBeInTheDocument();
    expect(within(lab).getAllByText("ITD / ILD").length).toBeGreaterThan(0);
    expect(within(lab).queryByRole("region", { name: "空间音频关键解释" })).not.toBeInTheDocument();
    expect(within(lab).getByText("直达声")).toBeInTheDocument();
    expect(within(lab).getByText("早期反射")).toBeInTheDocument();
    expect(within(lab).getByText("混响尾巴")).toBeInTheDocument();
    expect(within(lab).getByText(/示意能量包络/)).toBeInTheDocument();
    expect(within(lab).getByText("相对角度：-35°")).toBeInTheDocument();
    expect(within(lab).getByText(/ITD：0\.36 ms，左耳先到/)).toBeInTheDocument();
    expect(within(lab).getByText(/当前双耳线索：左耳先到 \/ 左侧更强/)).toBeInTheDocument();

    fireEvent.change(within(lab).getByRole("slider", { name: "声源角度" }), {
      target: { value: "60" }
    });
    expect(within(lab).getByText("声源角度：+60°")).toBeInTheDocument();
    expect(within(lab).getByText("相对角度：+60°")).toBeInTheDocument();
    expect(within(lab).getByText(/当前双耳线索：右耳先到 \/ 右侧更强/)).toBeInTheDocument();

    fireEvent.change(within(lab).getByRole("slider", { name: "头部朝向" }), {
      target: { value: "30" }
    });
    expect(within(lab).getByText("头部朝向：+30°")).toBeInTheDocument();
    expect(within(lab).getByText("相对角度：+30°")).toBeInTheDocument();
    expect(within(lab).getByText(/当前双耳线索：右耳先到 \/ 右侧更强/)).toBeInTheDocument();

    await user.click(within(lab).getByRole("button", { name: "头部追踪" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(lab).getByText(/头部追踪让声源固定在外部世界/)).toBeInTheDocument();
    expect(within(lab).getByText("坐标变换")).toBeInTheDocument();
    expect(within(lab).getByText("外部化声像")).toBeInTheDocument();
    expect(within(lab).queryByRole("img", { name: "房间反射时间响应图" })).not.toBeInTheDocument();
    await user.click(within(lab).getByRole("button", { name: "定位线索" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const directEnergy = () => Number(lab.querySelector(".spatial-direct-impulse")!.getAttribute("data-energy"));
    fireEvent.change(within(lab).getByRole("slider", { name: "距离" }), { target: { value: "1" } });
    const atOneMetre = directEnergy();
    fireEvent.change(within(lab).getByRole("slider", { name: "距离" }), { target: { value: "2" } });
    expect(directEnergy()).toBeCloseTo(atOneMetre / 4, 8);
    fireEvent.change(within(lab).getByRole("slider", { name: "房间反射" }), { target: { value: "0" } });
    for (const peak of lab.querySelectorAll(".spatial-early-impulse")) {
      expect(Number(peak.getAttribute("d")!.split(" ")[5])).toBe(214);
    }
    for (const line of lab.querySelectorAll(".spatial-tail-texture")) {
      expect(line.getAttribute("y1")).toBe(line.getAttribute("y2"));
    }
  });

  it("connects the traditional DSP topics in learning order", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /传统算法/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /基础信号处理/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "下一张卡片" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: "语音增强" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "上一张卡片" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "下一张卡片" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: "空间音频" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "下一张卡片" })).toBeDisabled();
  });

  it("opens the speech enhancement lab with SDK flow and enhancement controls", async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /传统算法/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /语音增强/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "语音增强" })).getByRole("button", {
        name: "打开语音增强实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("AEC");
    expect(screen.getByRole("button", { name: "返回详细内容" })).toBeInTheDocument();
    expect(screen.getByTestId("aec-track-output")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "语音增强算法" });
    await user.click(within(nav).getByRole("button", { name: /NS/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("NS");
    expect(screen.queryByTestId("aec-track-output")).not.toBeInTheDocument();
    expect(screen.getAllByRole("slider", { name: "处理强度" })).toHaveLength(1);
  });

  it("opens the core signal processing lab with FFT filters and dynamics views", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /传统算法/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /基础信号处理/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "基础信号处理" })).getByRole("button", {
        name: "打开基础信号处理实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "基础信号处理实验室" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回知识库" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回详细内容" })).toBeInTheDocument();
    const lab = screen.getByRole("region", { name: "基础信号处理实验台" });
    await user.click(screen.getByText("处理流程与应用位置"));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const stageFlow = within(lab).getByRole("list", { name: "音频处理阶段流程图" });
    expect(within(stageFlow).getByText("输入源")).toBeInTheDocument();
    expect(within(stageFlow).getByText("PCM 音频")).toBeInTheDocument();
    expect(within(stageFlow).getByText("FFT / STFT")).toBeInTheDocument();
    expect(within(stageFlow).getByText("EQ / 滤波")).toBeInTheDocument();
    expect(within(stageFlow).getByText("动态处理")).toBeInTheDocument();
    expect(within(stageFlow).getByText("输出去向")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "FFT / STFT：主要是分析和变换域入口" })).toBeInTheDocument();
    expect(screen.getByText(/常放在 PCM 之后/)).toBeInTheDocument();
    expect(screen.getByText(/FFT 快速计算一帧的离散傅里叶变换/)).toBeInTheDocument();
    const stftFlow = within(lab).getByRole("list", { name: "STFT 流程节点" });
    for (const label of ["输入 PCM", "分帧/加窗", "FFT", "频谱/特征"]) expect(within(stftFlow).getByText(label)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "完整 PCM 波形" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /STFT 时频图：横轴时间/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "纯音" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByTestId("stft-feature-bar")).not.toBeInTheDocument();
    expect(screen.getByText("频率格间距：31.25 Hz/bin")).toBeInTheDocument();
    const waveform = screen.getByTestId("stft-full-wave").getAttribute("d");
    const spectrum = () => screen.getByTestId("stft-spectrum-path").getAttribute("d");
    const initialSpectrum = spectrum();
    const initialWidth = screen.getByTestId("stft-frame-span").style.width;
    fireEvent.change(screen.getByRole("slider", { name: "Hop size" }), { target: { value: "128" } });
    expect(screen.getByRole("slider", { name: "观察帧" })).toHaveAttribute("max", "28");
    expect(spectrum()).toEqual(initialSpectrum);
    expect(screen.getByTestId("stft-full-wave").getAttribute("d")).toBe(waveform);
    await user.click(screen.getByRole("button", { name: "扫频" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const chirpSpectrum = spectrum();
    const windowed = screen.getByTestId("stft-windowed-wave").getAttribute("d");
    fireEvent.change(screen.getByRole("slider", { name: "观察帧" }), { target: { value: "18" } });
    expect(spectrum()).not.toEqual(chirpSpectrum);
    expect(screen.getByTestId("stft-windowed-wave").getAttribute("d")).not.toBe(windowed);
    expect(screen.getByTestId("stft-frame-readout")).toHaveTextContent("144.0–176.0 ms");
    fireEvent.change(screen.getByRole("slider", { name: "窗口长度" }), { target: { value: "1024" } });
    expect(screen.getByText("频率格间距：15.63 Hz/bin")).toBeInTheDocument();
    expect(screen.getByTestId("stft-frame-span").style.width).not.toBe(initialWidth);
    fireEvent.change(screen.getByRole("slider", { name: "窗口长度" }), { target: { value: "768" } });
    expect(screen.getByText("每帧时长：48.0 ms")).toBeInTheDocument();
    for (const label of ["短脉冲", "混合信号"]) {
      await user.click(screen.getByRole("button", { name: label }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      expect(screen.getByRole("button", { name: label })).toHaveAttribute("aria-pressed", "true");
    }

    await user.click(screen.getByRole("button", { name: "滤波器 / EQ" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "EQ / 滤波：主要是频段能量塑形" })).toBeInTheDocument();
    expect(screen.getByText(/通常放在 PCM 处理链中间/)).toBeInTheDocument();
    expect(screen.getByText(/参数 EQ 用中心频率、增益和 Q 控制某一段频率/)).toBeInTheDocument();
    const filterFlow = screen.getByRole("list", { name: "滤波器流程节点" });
    const filterChart = screen.getByRole("img", { name: "滤波器流程对应图" });
    expect(within(filterFlow).getByText("输入频谱")).toBeInTheDocument();
    expect(within(filterFlow).getByText("选择滤波器")).toBeInTheDocument();
    expect(within(filterFlow).getByText("频率响应")).toBeInTheDocument();
    expect(within(filterFlow).getByText("输出频谱")).toBeInTheDocument();
    expect(within(filterChart).getAllByText("输入频谱").length).toBeGreaterThan(0);
    expect(within(filterChart).getAllByText("选择滤波器").length).toBeGreaterThan(0);
    expect(within(filterChart).getAllByText("频率响应").length).toBeGreaterThan(0);
    expect(within(filterChart).getAllByText("输出频谱").length).toBeGreaterThan(0);
    expect(within(filterChart).getByText("原始波形")).toBeInTheDocument();
    expect(within(filterChart).getByText("滤波后波形")).toBeInTheDocument();
    const initialFilteredWave = screen.getByTestId("filtered-wave-path").getAttribute("d");
    expect(screen.getByText("低通：削弱截止频率以上的高频")).toBeInTheDocument();
    expect(screen.getByText("截止频率：2400 Hz")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Q" })).toHaveAttribute("min", "0");
    expect(screen.getByRole("slider", { name: "Q" })).toHaveAttribute("max", "20");
    const getOutputBarHeights = () =>
      screen.getAllByTestId("filter-output-bar").map((bar) => Number(bar.getAttribute("height")));
    const initialResponse = screen.getByTestId("filter-response-path").getAttribute("d");
    expect(screen.getAllByTestId("filter-input-bar").map(bar => bar.getAttribute("data-frequency"))).toEqual(["300", "1600", "5200"]);
    expect(screen.getAllByTestId("filter-output-bar").map(bar => bar.getAttribute("data-frequency"))).toEqual(["300", "1600", "5200"]);
    fireEvent.change(screen.getByRole("slider", { name: "Q" }), {
      target: { value: "20" }
    });
    expect(screen.getByText("Q：20.0")).toBeInTheDocument();
    expect(screen.getByTestId("filter-response-path").getAttribute("d")).not.toEqual(initialResponse);
    const lowpassOutputBarsBeforeCutoff = getOutputBarHeights();
    const initialCutoffX = Number(screen.getByTestId("filter-cutoff-marker").getAttribute("x1"));
    fireEvent.change(screen.getByRole("slider", { name: "截止频率" }), {
      target: { value: "4800" }
    });
    expect(Number(screen.getByTestId("filter-cutoff-marker").getAttribute("x1"))).toBeGreaterThan(initialCutoffX);
    expect(getOutputBarHeights()).not.toEqual(lowpassOutputBarsBeforeCutoff);
    expect(screen.getByTestId("filtered-wave-path").getAttribute("d")).not.toEqual(initialFilteredWave);
    await user.click(screen.getByRole("button", { name: "高通" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const highpassOutputBars = getOutputBarHeights();
    expect(highpassOutputBars[0]).toBeLessThan(highpassOutputBars[highpassOutputBars.length - 1]);

    await user.click(screen.getByRole("button", { name: "带通" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    fireEvent.change(screen.getByRole("slider", { name: "Q" }), {
      target: { value: "1" }
    });
    const wideBandpassOutputBars = getOutputBarHeights();
    const wideBandpassWave = screen.getByTestId("filtered-wave-path").getAttribute("d");
    fireEvent.change(screen.getByRole("slider", { name: "Q" }), {
      target: { value: "20" }
    });
    expect(getOutputBarHeights()).not.toEqual(wideBandpassOutputBars);
    expect(screen.getByTestId("filtered-wave-path").getAttribute("d")).not.toEqual(wideBandpassWave);

    const initialEqResponse = screen.getByTestId("filter-response-path").getAttribute("d");
    const initialOutputBarMaxHeight = Math.max(...getOutputBarHeights());
    fireEvent.change(screen.getByRole("slider", { name: "EQ 增益" }), {
      target: { value: "9" }
    });
    expect(screen.getByText("EQ 增益：+9 dB")).toBeInTheDocument();
    expect(screen.getByTestId("filter-response-path").getAttribute("d")).not.toEqual(initialEqResponse);
    expect(Math.max(...getOutputBarHeights())).toBeGreaterThan(initialOutputBarMaxHeight);
    expect(screen.getByText("这一步变化：截止频率、Q 和 EQ 增益共同改变频率响应，输出频谱会随各频段保留比例变化。")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "重置滤波参数" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("slider", { name: "Q" })).toHaveValue("1.2");
    expect(screen.getByRole("slider", { name: "截止频率" })).toHaveValue("2400");
    expect(screen.getByRole("slider", { name: "EQ 增益" })).toHaveValue("0");

    await user.click(screen.getByRole("button", { name: "动态处理" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "动态处理：主要是电平和峰值控制" })).toBeInTheDocument();
    expect(screen.getByText(/通常放在降噪\/EQ 之后、编码或 DAC 之前/)).toBeInTheDocument();
    expect(screen.getByText(/它不是 MP3\/AAC 这类编码压缩/)).toBeInTheDocument();
    const dynamicsFlow = screen.getByRole("list", { name: "动态处理流程节点" });
    const dynamicsChart = screen.getByRole("img", { name: "动态处理流程对应图" });
    expect(within(dynamicsFlow).getByText("输入数字电平")).toBeInTheDocument();
    expect(within(dynamicsFlow).getByText("电平检测")).toBeInTheDocument();
    expect(within(dynamicsFlow).getByText("增益计算")).toBeInTheDocument();
    expect(within(dynamicsFlow).getByText("输出电平")).toBeInTheDocument();
    expect(within(dynamicsChart).getAllByText("输入数字电平").length).toBeGreaterThan(0);
    expect(within(dynamicsChart).getAllByText("电平检测").length).toBeGreaterThan(0);
    expect(within(dynamicsChart).getAllByText("增益计算").length).toBeGreaterThan(0);
    expect(within(dynamicsChart).getAllByText("输出电平").length).toBeGreaterThan(0);
    expect(screen.getByText("超过阈值：输出 = T + (输入 - T) / Ratio")).toBeInTheDocument();
    expect(screen.getByText("超出量：max(0, -6 dBFS - -18 dBFS) = +12 dB")).toBeInTheDocument();
    expect(screen.getByText("Ratio：+12 dB / 3 = +4 dB")).toBeInTheDocument();
    expect(screen.getByText("输出：-14 dBFS；增益变化 -8 dB")).toBeInTheDocument();
    expect(within(dynamicsChart).getByTestId("dynamics-gain-reduction")).toBeInTheDocument();
    expect(screen.getByText(/虚线表示未压缩输出=输入/)).toBeInTheDocument();
    expect(screen.getByText(/衰减量：8.0 dB；线性增益 g = 0.398/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "增益变化随时间" })).toBeInTheDocument();
    const fixedInputEnvelope = screen.getByTestId("dynamics-input-envelope").getAttribute("d");
    const fixedGainHistory = screen.getByTestId("dynamics-gain-history").getAttribute("d");
    fireEvent.change(screen.getByRole("slider", { name: "观察时刻" }), { target: { value: "0" } });
    expect(screen.getByTestId("dynamics-gain-db")).toHaveTextContent("输出：-36 dBFS；增益变化 0 dB");
    expect(screen.getByTestId("dynamics-gain-history").getAttribute("d")).toEqual(fixedGainHistory);
    fireEvent.change(screen.getByRole("slider", { name: "观察时刻" }), { target: { value: "250" } });
    expect(screen.getByText("超过阈值后按 ratio 收缩，峰值被压低")).toBeInTheDocument();
    expect(screen.getByText("Threshold：-18 dBFS")).toBeInTheDocument();
    const initialThresholdY = Number(screen.getByTestId("dynamics-threshold-line").getAttribute("y1"));
    const initialOverThreshold = screen.getByTestId("dynamics-over-threshold").textContent;
    const initialRatioKept = screen.getByTestId("dynamics-ratio-kept").textContent;
    const initialGainDb = screen.getByTestId("dynamics-gain-db").textContent;
    fireEvent.change(screen.getByRole("slider", { name: "Threshold" }), {
      target: { value: "-30" }
    });
    expect(Number(screen.getByTestId("dynamics-threshold-line").getAttribute("y1"))).toBeGreaterThan(initialThresholdY);
    expect(screen.getByTestId("dynamics-over-threshold").textContent).not.toEqual(initialOverThreshold);
    fireEvent.change(screen.getByRole("slider", { name: "Ratio" }), {
      target: { value: "6" }
    });
    expect(screen.getByText("Ratio：6:1")).toBeInTheDocument();
    expect(screen.getByTestId("dynamics-ratio-kept").textContent).not.toEqual(initialRatioKept);
    expect(screen.getByTestId("dynamics-gain-db").textContent).not.toEqual(initialGainDb);
    expect(screen.getByTestId("dynamics-input-envelope").getAttribute("d")).toEqual(fixedInputEnvelope);
    expect(screen.getByTestId("dynamics-gain-history").getAttribute("d")).not.toEqual(fixedGainHistory);
    fireEvent.change(screen.getByRole("slider", { name: "Ratio" }), { target: { value: "1" } });
    expect(screen.getByTestId("dynamics-gain-db")).toHaveTextContent("增益变化 0 dB");
    expect(screen.getByText("Threshold 改变超出量；ratio 改变超出阈值部分保留多少，二者共同决定增益衰减。")).toBeInTheDocument();
  });

  it("renders the compact animated signal map without a screenshot preview", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("link", { name: "开始探索" })).toHaveAttribute("href", "#knowledge-content");
    expect(screen.getByTestId("animated-signal-panel")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("hero-signal-map")).toBeInTheDocument();
    expect(screen.queryByText("声音波形实验室预览")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.queryByText("Sound Wave Lab preview")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explore topics" })).toBeInTheDocument();
  });

  it("opens AI topic details directly from a topic card", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /语音识别 ASR/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "语音识别 ASR" });
    expect(within(details).getByRole("heading", { name: "语音识别 ASR" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "主题详情" })).not.toBeInTheDocument();
  });

  it("shows detailed topic-specific explanations in the details panel", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /语音识别 ASR/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "语音识别 ASR" });
    expect(within(details).getByRole("heading", { name: "先明确任务，再选择模型" })).toBeInTheDocument();
    expect(within(details).getByText(/把连续的语音波形转换成可编辑、可检索的文字/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "工程边界" })).toBeInTheDocument();
    expect(within(details).getByText(/识别率高不等于在所有噪声、口音和设备上都稳定/)).toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const englishDetails = screen.getByRole("main", { name: "Speech Recognition ASR" });
    expect(
      within(englishDetails).getByRole("heading", { name: "Define the task before choosing the model" })
    ).toBeInTheDocument();
    expect(
      within(englishDetails).getByText(/turns continuous speech waveforms into editable/)
    ).toBeInTheDocument();
    expect(within(englishDetails).getByRole("heading", { name: "Engineering boundary" })).toBeInTheDocument();
  });

  it("opens sound content directly without an intermediate dialog", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /什么是声音/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("main", { name: "什么是声音" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "打开声音波形实验室" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "阅读详细内容" })).not.toBeInTheDocument();
    expect(document.body).not.toHaveClass("details-open");
  });

  it("opens the sound guide and its lab directly from the card", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /什么是声音/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const page = screen.getByRole("main", { name: "什么是声音" });
    expect(within(page).getByRole("heading", { name: "1. 声音是什么？" })).toBeInTheDocument();
    expect(within(page).getByRole("img", { name: "振膜、空气疏密和固定观察点" })).toBeInTheDocument();
    const pressurePlot = within(page).getByRole("img", { name: "归一化观察点声压随时间变化" });
    expect(pressurePlot).toBeInTheDocument();
    expect(within(page).getByRole("img", { name: "归一化空气位移随时间变化" })).toBeInTheDocument();
    expect(within(page).queryByTestId("sound-composition-spectrum")).not.toBeInTheDocument();
    expect(within(page).getByRole("button", { name: "下一篇：读懂波形与频谱" })).toBeInTheDocument();
    expect(within(page).queryByRole("heading", { name: "声压级 dBSPL" })).not.toBeInTheDocument();
    expect(within(page).getByRole("button", { name: "打开声音波形实验室" })).toBeInTheDocument();

    await user.click(within(page).getByRole("button", { name: "打开声音波形实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "声音波形实验室" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回详细内容" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回知识库" })).toBeInTheDocument();
  });

  it("opens all five fundamental guides directly in both languages", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    for (const titles of [
      ["什么是声音", "声音与音频单位", "数字音频基础", "听感与指标", "读懂波形与频谱"],
      ["What Sound Is", "Sound and Audio Units", "Digital Audio Basics", "Listening Perception and Metrics", "Reading Waveforms and Spectra"]
    ]) {
      const chinese = titles[0] === "什么是声音";
      if (!chinese) await user.selectOptions(screen.getByRole("combobox", { name: /Language/ }), "en");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      for (const title of titles) {
        await user.click(within(screen.getByTestId("topic-grid")).getByRole("button", { name: new RegExp(title) }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
        expect(screen.getByRole("main", { name: title })).toBeInTheDocument();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: chinese ? "返回知识库" : "Back to knowledge base" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      }
    }
  });

  it("lets readers adjust parameters in the independent sound wave lab", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /什么是声音/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "什么是声音" })).getByRole("button", {
        name: "打开声音波形实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("img", { name: "当前声音波形图" })).toBeInTheDocument();
    expect(screen.getByText(/x\(t\) = 0.60 · sin\(2π · 440t \+ 0.00π\)/)).toBeInTheDocument();
    expect(screen.getByText(/T = 2.27 ms · λ ≈ 0.780 m/)).toBeInTheDocument();

    fireEvent.change(screen.getByRole("slider", { name: "频率" }), {
      target: { value: "880" }
    });
    fireEvent.change(screen.getByRole("slider", { name: "振幅" }), {
      target: { value: "0.8" }
    });
    fireEvent.change(screen.getByRole("slider", { name: "相位" }), {
      target: { value: "0.5" }
    });

    expect(screen.getByText(/x\(t\) = 0.80 · sin\(2π · 880t \+ 0.50π\)/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "三角波" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByText("当前波形：三角波")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "重置" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("slider", { name: "频率" })).toHaveValue("440");
    expect(screen.getByRole("slider", { name: "振幅" })).toHaveValue("0.6");
    expect(screen.getByRole("slider", { name: "相位" })).toHaveValue("0");
    const plot = screen.getByRole("img", { name: "当前声音波形图" });
    const reference = plot.querySelector(".sound-lab-reference")?.getAttribute("d");
    expect(plot.querySelector(".lab-wave-path")?.getAttribute("d")).toEqual(reference);
    fireEvent.change(screen.getByRole("slider", { name: "频率" }), { target: { value: "110" } });
    const path = plot.querySelector(".lab-wave-path")?.getAttribute("d") ?? "";
    // Fixed 10 ms means 1.1 cycles at 110 Hz, including the exact endpoint.
    expect(path).toContain(`L 720.00 ${(160 - 0.6 * 110 * Math.sin(2 * Math.PI * 1.1)).toFixed(2)}`);
    expect(plot.querySelector(".sound-lab-reference")?.getAttribute("d")).toEqual(reference);
    await user.click(screen.getByRole("checkbox", { name: /显示原始状态/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(plot.querySelector(".sound-lab-reference")).toBeNull();
  });

  it("replaces the active sound when switching waveforms during playback", async () => {
    const createdOscillators: Array<{
      connect: ReturnType<typeof vi.fn>;
      disconnect: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
      frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
      type: OscillatorType;
    }> = [];
    const createdGains: Array<{
      connect: ReturnType<typeof vi.fn>;
      disconnect: ReturnType<typeof vi.fn>;
      gain: {
        cancelScheduledValues: ReturnType<typeof vi.fn>;
        setValueAtTime: ReturnType<typeof vi.fn>;
      };
    }> = [];
    const createdContexts: Array<{
      currentTime: number;
      destination: object;
      createOscillator: ReturnType<typeof vi.fn>;
      createGain: ReturnType<typeof vi.fn>;
      close: ReturnType<typeof vi.fn>;
    }> = [];

    Object.defineProperty(window, "AudioContext", {
      configurable: true,
      value: vi.fn(() => {
        const context = {
          currentTime: 0,
          destination: {},
          createOscillator: vi.fn(() => {
            const oscillator = {
              connect: vi.fn(),
              disconnect: vi.fn(),
              start: vi.fn(),
              stop: vi.fn(),
              frequency: { setValueAtTime: vi.fn() },
              type: "sine" as OscillatorType
            };
            createdOscillators.push(oscillator);
            return oscillator;
          }),
          createGain: vi.fn(() => {
            const gain = {
              connect: vi.fn(),
              disconnect: vi.fn(),
              gain: {
                cancelScheduledValues: vi.fn(),
                setValueAtTime: vi.fn()
              }
            };
            createdGains.push(gain);
            return gain;
          }),
          close: vi.fn()
        };
        createdContexts.push(context);
        return context;
      })
    });

    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /什么是声音/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "什么是声音" })).getByRole("button", {
        name: "打开声音波形实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "播放" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(createdOscillators).toHaveLength(1);
    expect(createdOscillators[0].type).toBe("sine");

    await user.click(screen.getByRole("button", { name: "方波" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(createdOscillators).toHaveLength(2);
    expect(createdOscillators[0].stop).toHaveBeenCalledWith(0);
    expect(createdOscillators[0].disconnect).toHaveBeenCalled();
    expect(createdGains[0].gain.setValueAtTime).toHaveBeenLastCalledWith(0, 0);
    expect(createdGains[0].disconnect).toHaveBeenCalled();
    expect(createdContexts[0].close).toHaveBeenCalled();
    expect(createdOscillators[1].type).toBe("square");

    await user.click(screen.getByRole("button", { name: "三角波" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(createdOscillators).toHaveLength(3);
    expect(createdOscillators[1].stop).toHaveBeenCalledWith(0);
    expect(createdContexts[1].close).toHaveBeenCalled();
    expect(createdOscillators[2].type).toBe("triangle");
    expect(screen.getByText("播放中")).toBeInTheDocument();
  });

  it("opens the independent sound wave lab from the sound details panel", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /什么是声音/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const details = screen.getByRole("main", { name: "什么是声音" });

    await user.click(within(details).getByRole("button", { name: "打开声音波形实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.queryByRole("dialog", { name: "主题详情" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "声音波形实验室" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "当前声音波形图" })).toBeInTheDocument();
    expect(screen.getByText("周期 T（时间）")).toBeInTheDocument();

    const lowFrequencyPath = screen.getByRole("img", { name: "当前声音波形图" }).querySelector(".lab-wave-path")?.getAttribute("d") ?? "";

    fireEvent.change(screen.getByRole("slider", { name: "频率" }), {
      target: { value: "880" }
    });

    const highFrequencyPath = screen.getByRole("img", { name: "当前声音波形图" }).querySelector(".lab-wave-path")?.getAttribute("d") ?? "";
    expect(highFrequencyPath).not.toEqual(lowFrequencyPath);
    const countCenterCrossings = (path = "") => {
      const values = Array.from(path.matchAll(/[ML]\s+[-\d.]+\s+([-\d.]+)/g), (match) => Number(match[1]) - 160);

      return values.slice(1).reduce((crossings, value, index) => {
        const previous = values[index];
        return previous * value < 0 ? crossings + 1 : crossings;
      }, 0);
    };
    expect(countCenterCrossings(highFrequencyPath)).toBeGreaterThan(countCenterCrossings(lowFrequencyPath));

    await user.click(screen.getByRole("button", { name: "返回知识库" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "音频技术分享" })).toBeInTheDocument();
  });

  it("opens the digital audio guide directly from its card", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /数字音频基础/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "数字音频基础" });
    expect(within(details).getByRole("heading", { name: "采样" })).toBeInTheDocument();
    expect(within(details).getByRole("button", { name: "打开采样、量化与编码实验室" })).toBeInTheDocument();

    expect(screen.getByRole("main", { name: "数字音频基础" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "基本原理一：采样与奈奎斯特频率" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "基本原理二：傅里叶变换把波形拆成频率" })).toBeInTheDocument();
    expect(screen.getByText(/FFT 是更快地计算 DFT 的算法/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "三个分量及其合成波形" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "不足采样产生混叠与足够采样的对比" })).toBeInTheDocument();
    expect(screen.getByText(/定理针对严格带限信号的完整样本序列/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "位深决定幅度能分多细" })).toBeInTheDocument();
    expect(screen.getByText("SQNR ≈ 6.02n + 1.76 dB")).toBeInTheDocument();
  });

  it("places the four fundamentals lab entries before their main explanations", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const topics = [
      ["什么是声音", "打开声音波形实验室"],
      ["声音与音频单位", "打开声音与音频单位实验室"],
      ["数字音频基础", "打开采样、量化与编码实验室"],
      ["听感与指标", "打开听感与指标实验室"]
    ] as const;

    for (const [topicTitle, labLabel] of topics) {
      await user.click(screen.getByRole("button", { name: new RegExp(topicTitle) }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
      const page = screen.getByRole("main", { name: topicTitle });
      const labButton = within(page).getByRole("button", { name: labLabel });
      const firstFlow = page.querySelector(".sound-topic-flow, .sound-propagation");

      expect(firstFlow).not.toBeNull();
      expect(labButton.compareDocumentPosition(firstFlow as Element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      await user.click(within(page).getByRole("button", { name: "返回知识库" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    }
  });

  it("lets readers compare sampling rate and bit depth in the digital audio lab", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /数字音频基础/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "数字音频基础" })).getByRole("button", {
        name: "打开采样、量化与编码实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "采样、量化与编码实验室" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回详细内容" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回知识库" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "采样与量化可视化图" })).toBeInTheDocument();
    expect(screen.getByText("当前采样点：24 个")).toBeInTheDocument();
    expect(screen.getByText("当前量化等级：16 级")).toBeInTheDocument();
    expect(screen.getByTestId("digital-bit-depth-guide")).toBeInTheDocument();
    expect(screen.getAllByTestId("digital-bit-depth-level")).toHaveLength(16);

    fireEvent.change(screen.getByRole("slider", { name: "采样点数" }), {
      target: { value: "12" }
    });
    fireEvent.change(screen.getByRole("slider", { name: "位深" }), {
      target: { value: "3" }
    });

    expect(screen.getByText("当前采样点：12 个")).toBeInTheDocument();
    expect(screen.getByText("当前量化等级：8 级")).toBeInTheDocument();
    expect(screen.getAllByTestId("digital-bit-depth-level")).toHaveLength(8);
    expect(screen.getByText(/位深决定纵向幅度等级/)).toBeInTheDocument();

    const quantizedPathBeforeFrequencyChange = screen.getByTestId("digital-step-path").getAttribute("d");
    fireEvent.change(screen.getByRole("slider", { name: "输入频率" }), {
      target: { value: "5" }
    });

    expect(screen.getByText("输入频率：5 个周期")).toBeInTheDocument();
    expect(screen.getByTestId("digital-step-path").getAttribute("d")).not.toBe(quantizedPathBeforeFrequencyChange);

    await user.click(screen.getByRole("button", { name: "误差曲线" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByText("显示模式：误差曲线")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "返回知识库" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "音频技术分享" })).toBeInTheDocument();
  });

  it("shows how quantized samples become PCM words", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /数字音频基础/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "数字音频基础" });

    await user.click(within(details).getByRole("button", { name: "打开采样、量化与编码实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "PCM 编码" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByText("显示模式：PCM 编码")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "如何变成 PCM" })).toBeInTheDocument();
    expect(screen.getByText("模拟值 → 量化值 → 整数样本值 → 二进制 PCM")).toBeInTheDocument();
    expect(screen.getByText("PCM 码率 = 采样率 × 位深 × 声道数")).toBeInTheDocument();
    expect(screen.getByText("48 kHz × 16-bit × 2 声道 = 1536 kbps")).toBeInTheDocument();
    expect(screen.getByText(/采样 #1/)).toBeInTheDocument();
  });

  it("links compression choices to the codec article and keeps sample encoding in the digital audio lab", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /数字音频基础/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.queryByRole("heading", { name: "MP3" })).not.toBeInTheDocument();
    expect(screen.getByText(/这不是再次采样/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "音频编解码" }).some(link => link.getAttribute("href") === "#/topics/audio-codec")).toBe(true);
    await user.click(
      within(screen.getByRole("main", { name: "数字音频基础" })).getByRole("button", {
        name: "打开采样、量化与编码实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "如何变成 PCM" })).toBeInTheDocument();
    expect(screen.getByText("模拟值 → 量化值 → 整数样本值 → 二进制 PCM")).toBeInTheDocument();
    expect(screen.getByText("PCM 码率 = 采样率 × 位深 × 声道数")).toBeInTheDocument();
    expect(screen.getByText(/采样 #1/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "PCM 如何变成 WAV" })).toBeInTheDocument();
    expect(screen.getByText("这里关注封装关系：文件头描述参数，PCM Data 保存样本。")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "编码格式快速对比" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "返回详细内容" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "PCM、WAV 和压缩编码不是一回事" })).toBeInTheDocument();
  });

  it("merges converter knowledge into digital audio without a separate hardware card", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.queryByRole("button", { name: /^音频硬件 ADC/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^音频基础 数字音频基础/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const details = screen.getByRole("main", { name: "数字音频基础" });
    expect(within(details).getByRole("heading", { name: "从 ADC 输入范围到 DAC 模拟输出" })).toBeInTheDocument();
    expect(within(details).getByText(/0.2 V 峰值经 4 倍增益/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "硬件 Codec：把转换链路集成到芯片" })).toBeInTheDocument();
  });

  it("expands amplifier speaker knowledge with detailed terms and a lab entry", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /功放与扬声器/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "功放与扬声器" });
    expect(within(details).getByText(/功放负责把 DAC、Codec 或前级输出的小信号/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "功放是什么" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "Class A / AB / D" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "动圈扬声器" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "阻抗" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "灵敏度" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "分频器" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "Thiele-Small 参数" })).toBeInTheDocument();
    expect(within(details).getByText(/Fs 是自由空气谐振频率/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "密闭箱 vs 倒相箱" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "分频阶数与相位" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "主动分频 vs 被动分频" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "线阵列扬声器" })).toBeInTheDocument();
    const labEntry = within(details).getByRole("region", { name: "当前主题实验室入口" });
    expect(within(labEntry).getByRole("button", { name: "打开功放与扬声器实验室" })).toBeInTheDocument();
    expect(labEntry.compareDocumentPosition(within(details).getByRole("heading", { name: "功放是什么" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const anatomy = within(details).getByRole("region", { name: "功放与扬声器实物图解" });
    expect(within(anatomy).getByRole("img", { name: "Synte 2 音频功放板实物图" })).toBeInTheDocument();
    expect(within(anatomy).getByRole("img", { name: "功放板原理图" })).toBeInTheDocument();
    await user.click(within(anatomy).getByRole("button", { name: "动圈扬声器" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(anatomy).getByRole("img", { name: "两个动圈低音扬声器单元实物图" })).toBeInTheDocument();
    expect(within(anatomy).getByRole("img", { name: "动圈扬声器原理图" })).toBeInTheDocument();
    await user.click(within(anatomy).getByRole("button", { name: "被动分频器" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(anatomy).getByRole("img", { name: "B&W DM2000 扬声器被动分频器实物图" })).toBeInTheDocument();
    expect(within(details).getByRole("button", { name: "打开功放与扬声器实验室" })).toBeInTheDocument();
  });

  it("opens the system audio article with inline diagrams", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频软件/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /系统音频架构/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const page = screen.getByRole("main", { name: "系统音频架构" });
    expect(within(page).getByText(/系统音频架构回答的是/)).toBeInTheDocument();
    expect(within(page).queryByRole("region", { name: "当前模块在音频链路中的位置" })).not.toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "系统如何管理一条音频流" })).toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "先分清播放、采集和全双工" })).toBeInTheDocument();
    expect(within(page).getByText("应用 → 设备")).toBeInTheDocument();
    expect(within(page).getByText("设备 → 应用")).toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "请求生命周期" })).toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "策略与数据流分离" })).toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "平台边界" })).toBeInTheDocument();
    expect(within(page).queryByRole("heading", { name: "音频服务" })).not.toBeInTheDocument();
    expect(within(page).queryByRole("heading", { name: "HAL / 驱动" })).not.toBeInTheDocument();
    expect(within(page).getByText(/不展开具体 DSP 算法、接口时序或低延迟调参/)).toBeInTheDocument();
    expect(within(page).queryByRole("button", { name: "打开系统音频架构实验室" })).not.toBeInTheDocument();
    expect(within(page).getByRole("region", { name: "系统音频架构总览" })).toBeInTheDocument();
  });

  it("opens a dedicated real-time audio page with deadline concepts", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频软件/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /实时音频处理/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const page = screen.getByRole("main", { name: "实时音频处理" });
    expect(within(page).getByText(/每一小块音频都在截止时间前完成计算/)).toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "一块 PCM 如何经过实时处理" })).toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "Buffer size" })).toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "回调 deadline" })).toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "XRUN" })).toBeInTheDocument();
    expect(within(page).getByRole("heading", { name: "实时安全操作" })).toBeInTheDocument();
    expect(within(page).getByText(/避免锁等待、磁盘 IO、网络请求、大量日志和运行期分配/)).toBeInTheDocument();
    expect(within(page).getByRole("button", { name: "打开实时音频处理实验室" })).toBeInTheDocument();
  });

  it("opens the real-time audio processing lab and simulates deadline xruns", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频软件/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /实时音频处理/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      screen.getByRole("button", {
        name: "打开实时音频处理实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "实时音频处理实验室" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回知识库" })).toBeInTheDocument();
    const lab = screen.getByRole("region", { name: "实时音频处理实验台" });
    expect(within(lab).getByRole("img", { name: "基础音频处理流程图" })).toBeInTheDocument();
    expect(within(lab).getByRole("img", { name: "ALSA 采集 PCM 到编码流程图" })).toBeInTheDocument();
    expect(within(lab).getByRole("img", { name: "MP3 解码到 PCM 播放流程图" })).toBeInTheDocument();
    expect(within(lab).getByRole("img", { name: "典型 SoC AEC 和 3A 处理框图" })).toBeInTheDocument();
    const basicFlow = within(lab).getByRole("img", { name: "基础音频处理流程图" });
    expect(basicFlow).toHaveAttribute("data-layout", "horizontal");
    expect(within(basicFlow).getByText("编码")).toBeInTheDocument();
    expect(within(basicFlow).getByText("传输 / 缓存")).toBeInTheDocument();
    expect(within(basicFlow).getByText("解码")).toBeInTheDocument();
    expect(basicFlow).toHaveTextContent("播放侧 filter / DSP");
    expect(within(basicFlow).getByText("播放驱动")).toBeInTheDocument();
    expect(within(basicFlow).getByText("D/A 转换")).toBeInTheDocument();
    expect(within(basicFlow).getByText("功放")).toBeInTheDocument();
    expect(within(basicFlow).getByText("声音输出")).toBeInTheDocument();
    expect(within(basicFlow).queryByText("编码 / 传输 / 播放")).not.toBeInTheDocument();
    const concreteExamples = lab.querySelector(".realtime-example-flow-pair");
    expect(concreteExamples).toBeInTheDocument();
    const captureFlow = within(lab).getByRole("img", { name: "ALSA 采集 PCM 到编码流程图" });
    expect(within(captureFlow).getByText("麦克风")).toBeInTheDocument();
    expect(captureFlow).toHaveTextContent("模拟前端 / Codec ADC");
    expect(captureFlow).toHaveTextContent("本例 Codec 通过 I2S");
    expect(captureFlow).toHaveTextContent("576 samples / 36 ms");
    expect(captureFlow).not.toHaveTextContent("PDM");
    expect(captureFlow.querySelectorAll(".realtime-flow-node-copy")).toHaveLength(12);
    expect(screen.getByText("默认格式：16 kHz / mono / 16-bit PCM")).toBeInTheDocument();
    expect(screen.getByText("32 ms 处理帧：512 samples / 1024 bytes")).toBeInTheDocument();
    expect(screen.getByText("采集 period：32.00 ms")).toBeInTheDocument();
    expect(screen.getByText("每块处理预算：32.00 ms")).toBeInTheDocument();
    expect(screen.getByText("首帧样本攒齐时间：64.00 ms")).toBeInTheDocument();
    expect(screen.queryByText("状态：稳定")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "32 ms 一块：数据会不会越积越多？" })).toBeInTheDocument();
    expect(screen.getByLabelText("每块处理耗时")).toHaveValue("12");
    expect(captureFlow).toHaveTextContent("ALSA ring buffer");
    expect(captureFlow).toHaveTextContent("copy_to_user / mmap");
    expect(captureFlow).toHaveTextContent("32ms filter frame");
    expect(captureFlow).toHaveTextContent("MP3 frame");
    const playbackFlow = within(lab).getByRole("img", { name: "MP3 解码到 PCM 播放流程图" });
    expect(concreteExamples).toContainElement(captureFlow);
    expect(concreteExamples).toContainElement(playbackFlow);
    expect(playbackFlow.querySelectorAll(".realtime-flow-node-copy")).toHaveLength(13);
    expect(within(playbackFlow).getByText("网络包 / 文件码流")).toBeInTheDocument();
    expect(playbackFlow).toHaveTextContent("接收 buffer / jitter buffer");
    expect(within(playbackFlow).getByText("解码器输入 buffer")).toBeInTheDocument();
    expect(playbackFlow).toHaveTextContent("PCM playback buffer");
    expect(playbackFlow).toHaveTextContent("ALSA playback ring buffer");
    expect(playbackFlow).toHaveTextContent("I2S / TDM / USB Audio");
    expect(playbackFlow).toHaveTextContent("Codec DAC / 模拟处理");
    expect(within(playbackFlow).getByText("功放")).toBeInTheDocument();
    expect(within(playbackFlow).getAllByText("扬声器").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "jitter buffer" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "解码器输入 buffer" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "PCM playback buffer" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "ALSA playback ring buffer" })).toBeInTheDocument();
    const socAecDiagram = within(lab).getByRole("img", { name: "典型 SoC AEC 和 3A 处理框图" });
    expect(within(socAecDiagram).getByText("远端音频")).toBeInTheDocument();
    expect(within(socAecDiagram).getByText("ADEC")).toBeInTheDocument();
    expect(within(socAecDiagram).getByText("AO / Mixer")).toBeInTheDocument();
    expect(within(socAecDiagram).getByText("AEC 参考 PCM")).toBeInTheDocument();
    expect(within(socAecDiagram).getByText("回采信号用于 AEC")).toBeInTheDocument();
    expect(within(socAecDiagram).getByText("AI / DMA")).toBeInTheDocument();
    expect(within(socAecDiagram).getByText("AEC")).toBeInTheDocument();
    expect(within(socAecDiagram).getByText("NS / ANR")).toBeInTheDocument();
    expect(within(socAecDiagram).getByText("AGC")).toBeInTheDocument();
    expect(within(socAecDiagram).getByText("AENC")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "AEC reference buffer" })).toBeInTheDocument();
    expect(screen.getByText(/播放参考通常取自 AO\/Mixer 输出/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "典型 SoC 命名差异" })).toBeInTheDocument();
    expect(screen.getByText(/瑞芯微、君正、SigmaStar/)).toBeInTheDocument();

    expect(within(lab).queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.getByLabelText("每块启动前的调度等待")).toHaveValue("4");
    expect(screen.getByText(/这是固定参数教学例子，不是实测/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "实时安全规则" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "排查方向" })).toBeInTheDocument();
    expect(screen.getByText(/CPU 峰值过高/)).toBeInTheDocument();
  });

  it("keeps real-time audio flow diagrams separated from static metrics", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频软件/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /实时音频处理/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      screen.getByRole("button", {
        name: "打开实时音频处理实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const lab = screen.getByRole("region", { name: "实时音频处理实验台" });
    const visual = within(lab).getByRole("region", { name: "实时音频调度图" });
    const metrics = lab.querySelector(".realtime-audio-metrics");
    const flowGrid = lab.querySelector(".realtime-flow-grid");

    expect(lab).toHaveClass("realtime-audio-workbench");
    expect(metrics).toHaveClass("realtime-audio-metrics");
    expect(flowGrid).toBeInTheDocument();
    expect(visual).toContainElement(flowGrid as HTMLElement);
    expect(flowGrid?.querySelector(".realtime-example-flow-pair")).toBeInTheDocument();
    expect(within(lab).queryByRole("slider")).not.toBeInTheDocument();
    expect(within(visual).getByRole("img", { name: "基础音频处理流程图" })).toHaveAttribute(
      "viewBox",
      expect.stringMatching(/^0 0 1480 /)
    );
    expect(within(visual).getByRole("img", { name: "ALSA 采集 PCM 到编码流程图" })).toHaveAttribute(
      "viewBox",
      expect.stringMatching(/^0 0 1480 /)
    );
    expect(within(visual).getByRole("img", { name: "MP3 解码到 PCM 播放流程图" })).toHaveAttribute(
      "viewBox",
      expect.stringMatching(/^0 0 1480 /)
    );
    expect(within(visual).getByRole("img", { name: "典型 SoC AEC 和 3A 处理框图" })).toHaveAttribute("viewBox", "0 0 1180 620");
  });

  it("opens the system audio architecture lab from the software topic", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /系统音频架构/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("main", { name: "系统音频架构" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回知识库" })).toBeInTheDocument();
    const overview = screen.getByRole("region", { name: "系统音频架构总览" });
    expect(overview).toBeInTheDocument();
    const linuxDiagram = within(overview).getByRole("img", { name: "Linux 音频架构示例框图" });
    expect(linuxDiagram).toBeInTheDocument();
    expect(within(linuxDiagram).getByText("PipeWire / PulseAudio / JACK")).toBeInTheDocument();
    expect(within(linuxDiagram).getByText("中间件")).toBeInTheDocument();
    expect(within(linuxDiagram).getByText("ALSA 用户态接口")).toBeInTheDocument();
    expect(within(linuxDiagram).getByText("Linux Kernel ALSA 驱动")).toBeInTheDocument();
    expect(within(linuxDiagram).getAllByText("驱动")).toHaveLength(1);
    expect(within(linuxDiagram).getByText("ALSA 用户态接口").closest(".system-audio-architecture-box")).toHaveClass("software");
    expect(within(linuxDiagram).getByText("硬件")).toBeInTheDocument();
    expect(within(overview).queryByRole("img", { name: "播放和采集数据流方向图" })).not.toBeInTheDocument();
    expect(within(overview).getByText(/Linux 只是具体映射/)).toBeInTheDocument();
  });

  it.each(["zh", "zh-Hant", "en", "ja", "ko"] as const)("separates sample, codec and container layers with optional technical reference (%s)", async language => {
    window.localStorage.setItem("audio-technology-language", language);
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const topic = categories.flatMap(category => category.topics).find(topic => topic.title.en === "Audio Codecs")!;
    const card = within(screen.getByTestId("topic-grid")).getAllByRole("button")
      .find(button => button.querySelector("h3")?.textContent === topic.title[language]);
    await user.click(card!);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const main = screen.getByRole("main", { name: topic.title[language] });
    expect(topic.detail.lab).toBeUndefined();
    expect(main.querySelector(".sound-topic-cta")).not.toBeInTheDocument();
    const rateFamilies = main.querySelector(".audio-codec-rate-grid")!;
    expect(within(rateFamilies as HTMLElement).getAllByRole("heading").map(heading => heading.textContent))
      .toEqual(["PCM", "IMA ADPCM", "FLAC", "MP3 / AAC / Opus"]);
    expect(rateFamilies.textContent).toContain("48,000 × 16 × 2 = 1,536,000 bit/s");
    expect(rateFamilies.textContent).toContain("16,000 × 4 × 1 ≈ 64,000 bit/s");
    expect(rateFamilies.textContent).toContain("1,536 kbps ÷ 128 kbps = 12:1");
    const layers = main.querySelector(".audio-codec-layer-path")!;
    expect(within(layers as HTMLElement).getAllByRole("heading").map(heading => heading.textContent)).toEqual(["PCM", "AAC", "M4A / MP4"]);
    expect(layers.textContent).toContain("1536 kbps");
    expect(layers.textContent).toContain("128 kbps");
    const internalFlow = main.querySelector(".audio-codec-topic-path-grid")!.closest("details")!;
    expect(internalFlow).not.toHaveAttribute("open");
    await user.click(internalFlow.querySelector("summary")!);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(internalFlow).toHaveAttribute("open");
    expect(internalFlow.querySelectorAll(".audio-codec-topic-path")).toHaveLength(2);
  });

  it("keeps audio codec principles and references in a standalone article", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /音频编解码/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "音频编解码" });
    expect(within(details).getByText("压缩编解码算法")).toBeInTheDocument();
    expect(within(details).getByText("不是硬件章节中的音频 Codec 芯片")).toBeInTheDocument();
    expect(within(details).getByText("解码回 PCM")).toBeInTheDocument();
    expect(within(details).queryByText("压缩 Codec 处理的是数据表示")).not.toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "编码和解码是两个方向" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "帧长与算法延迟" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "蓝牙 Codec" })).toBeInTheDocument();
    expect(within(details).queryByRole("button", { name: "打开音频编解码实验室" })).not.toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "格式对比" })).toBeInTheDocument();
    expect(screen.getAllByText("FLAC").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "LDAC" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "LC3" })).toBeInTheDocument();
    expect(screen.getByText(/通俗理解：像把原始录音直接逐点记下来/)).toBeInTheDocument();
    expect(screen.getByText(/16 kHz 采样率的 PCM 最高只到 8 kHz/)).toBeInTheDocument();
    expect(screen.getByText(/MP3 不会固定砍掉某个频率/)).toBeInTheDocument();
    expect(screen.getByText(/100、102、104、106/)).toBeInTheDocument();
    expect(screen.getByText(/Opus 本身不监测网络/)).toBeInTheDocument();
    expect(screen.getByText(/例子：LDAC 990 kbps 更像走更宽的无线通道/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "编码压缩率对比" })).toBeInTheDocument();
    expect(screen.getByText("PCM / PCM WAV")).toBeInTheDocument();
    expect(screen.getByText("约 1:1")).toBeInTheDocument();
    expect(screen.getByText("MP3 / AAC")).toBeInTheDocument();
    expect(screen.getByText("约 4.8:1 到 16:1")).toBeInTheDocument();
    const sampleRateReference = screen.getByText("补充参考：采样率与音质边界");
    expect(sampleRateReference.closest("details")).not.toHaveAttribute("open");
    await user.click(sampleRateReference);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "采样率音质差异对比" })).toBeInTheDocument();
    const sampleRateTable = details.querySelector(".audio-codec-reference-table.sample-rate") as HTMLElement;
    expect(within(sampleRateTable).getByText("8 kHz")).toBeInTheDocument();
    expect(within(sampleRateTable).getByText("最高约 4 kHz")).toBeInTheDocument();
    expect(within(sampleRateTable).getByText("48 kHz")).toBeInTheDocument();
    expect(within(sampleRateTable).getByText("最高约 24 kHz")).toBeInTheDocument();

    const scenarios = screen.getByRole("table", { name: "场景选型" });
    expect(within(scenarios).getByText("音乐存储")).toBeInTheDocument();
    expect(within(scenarios).getByText("蓝牙耳机")).toBeInTheDocument();
    expect(within(scenarios).getByText("低延迟互动")).toBeInTheDocument();
  });

  it("switches system audio architecture lab flows", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /系统音频架构/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("button", { name: "播放链路" })).toHaveAttribute("aria-pressed", "true");
    let flowChart = screen.getByRole("img", { name: "播放链路流程图" });
    expect(flowChart).toHaveAttribute("viewBox", "0 0 1240 680");
    const playbackNodes = flowChart.querySelectorAll(".system-audio-node");
    expect(playbackNodes[0]).toHaveAttribute("width", "252");
    expect(playbackNodes[0]).toHaveAttribute("height", "152");
    expect(new Set(Array.from(playbackNodes).map((node) => node.getAttribute("y"))).size).toBeGreaterThan(1);
    expect(within(flowChart).getByText("App 播放请求")).toBeInTheDocument();
    expect(within(flowChart).getByText("混音 / 重采样")).toBeInTheDocument();
    expect(flowChart.querySelector('path[d="M 668 448 H 612"]')).toBeInTheDocument();
    expect(flowChart.querySelector('path[d="M 360 448 H 304"]')).toBeInTheDocument();
    expect(flowChart.querySelector('path[d="M 304 170 H 360"]')).toBeInTheDocument();
    expect(screen.getAllByText("播放链路重点：系统把应用输出映射到当前可用的输出设备。").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "录音链路" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    flowChart = screen.getByRole("img", { name: "录音链路流程图" });
    const captureNodes = flowChart.querySelectorAll(".system-audio-node");
    expect(captureNodes[0]).toHaveAttribute("width", "252");
    expect(captureNodes[0]).toHaveAttribute("height", "152");
    expect(new Set(Array.from(captureNodes).map((node) => node.getAttribute("y"))).size).toBeGreaterThan(1);
    expect(within(flowChart).getByText("麦克风 / ADC")).toBeInTheDocument();
    expect(within(flowChart).getByText("授权后交付")).toBeInTheDocument();
    expect(within(flowChart).getByText("可选预处理")).toBeInTheDocument();
    expect(flowChart.querySelector('path[d="M 668 448 H 612"]')).toBeInTheDocument();
    expect(flowChart.querySelector('path[d="M 360 448 H 304"]')).toBeInTheDocument();
    expect(screen.getByText(/权限与隐私属于控制策略，不是处理 PCM 的滤波步骤/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "全双工语音" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    flowChart = screen.getByRole("img", { name: "全双工语音流程图" });
    const duplexNodes = flowChart.querySelectorAll(".system-audio-node");
    expect(duplexNodes[0]).toHaveAttribute("width", "252");
    expect(duplexNodes[0]).toHaveAttribute("height", "152");
    expect(within(flowChart).getByText("采集流")).toBeInTheDocument();
    expect(within(flowChart).getByText("AEC / NS / AGC")).toBeInTheDocument();
    expect(within(flowChart).getByText("回放参考")).toBeInTheDocument();
    expect(flowChart.querySelector('path[d="M 632 170 H 696"]')).not.toBeInTheDocument();
    expect(flowChart.querySelector('path[d="M 348 170 V 78 H 822 V 94"]')).toHaveClass("reference");
    expect(flowChart.querySelector('path[d="M 822 246 C 822 330 632 354 548 386"]')).toHaveClass("reference");
    expect(flowChart.querySelector('path[d="M 506 246 C 416 318 286 342 190 386"]')).toHaveClass("echo");
    expect(screen.getAllByText("全双工重点：系统只说明回放参考和采集流怎样接入语音链路。").length).toBeGreaterThan(0);
  });

  it("opens the amplifier speaker lab from the hardware topic", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /功放与扬声器/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "被动分频器" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const passivePrinciple = screen.getByRole("img", { name: "被动分频器原理图" });
    expect(passivePrinciple.querySelector('path[d="M48 150 H572"]')).not.toBeInTheDocument();
    expect(passivePrinciple.querySelector('path[d="M150 150 H224 M224 150 V92 H280 M224 150 V208 H280"]')).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", {
        name: "打开功放与扬声器实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "功放与扬声器实验室" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回知识库" })).toBeInTheDocument();
    const signalChain = screen.getByRole("region", { name: "功放与扬声器信号链" });
    expect(signalChain).toBeInTheDocument();
    expect(within(signalChain).getByText("DAC / Codec 输出")).toBeInTheDocument();
    expect(within(signalChain).getByText("功放")).toBeInTheDocument();
    expect(within(signalChain).getByText("被动分频（如有）")).toBeInTheDocument();
    expect(within(signalChain).getByText("扬声器单元")).toBeInTheDocument();
    expect(within(signalChain).getByText("空气声波")).toBeInTheDocument();
  });

  it("switches amplifier speaker lab diagram modes and amplifier classes", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /功放与扬声器/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      screen.getByRole("button", {
        name: "打开功放与扬声器实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("button", { name: "功放类型" })).toHaveAttribute("aria-pressed", "true");
    const classDChart = screen.getByRole("img", { name: "Class D 功放图解" });
    expect(classDChart).toBeInTheDocument();
    expect(within(classDChart).getByText("从左到右：输入小信号 → 功放工作方式 → 功率输出 → 扬声器负载")).toBeInTheDocument();
    expect(within(classDChart).getByText("输入与输出各自展示同一周期；电压仅示意，横向间距不是传播时间")).toBeInTheDocument();
    const pwmPath = classDChart.querySelector(".amp-output-wave")!.getAttribute("d")!;
    const highEnds = [...pwmPath.matchAll(/V 138 H ([\d.]+)/g)].map(match => Number(match[1]));
    expect(highEnds).toHaveLength(10);
    const duties = highEnds.map((end, index) => (end - 438 - index * 10.8) / 10.8);
    expect(Math.max(...duties)).toBeGreaterThan(0.85);
    expect(Math.min(...duties)).toBeLessThan(0.15);
    duties.forEach((duty, index) => expect(duty).toBeCloseTo(0.5 + 0.4 * Math.sin(2 * Math.PI * (index + 0.5) / 10), 2));
    expect(within(classDChart).getByText("输入小信号")).toBeInTheDocument();
    expect(within(classDChart).getByText("功放工作方式")).toBeInTheDocument();
    expect(within(classDChart).getByText("功率输出")).toBeInTheDocument();
    expect(within(classDChart).getByText("扬声器负载")).toBeInTheDocument();
    expect(within(classDChart).getByText("PWM 开关输出")).toBeInTheDocument();
    expect(within(classDChart).getByText("滤波后推动扬声器")).toBeInTheDocument();
    let ampPrinciple = screen.getByRole("region", { name: "Class D 基本原理" });
    expect(within(ampPrinciple).getByRole("heading", { name: "Class D 基本原理" })).toBeInTheDocument();
    expect(within(ampPrinciple).getByText(/音频信号先变成 PWM 或类似的高速开关脉冲/)).toBeInTheDocument();
    expect(within(ampPrinciple).getByText("优势：效率高、发热低，适合电池供电和小体积设备。")).toBeInTheDocument();
    expect(within(ampPrinciple).getByText(/外置 LC 是否需要取决于/)).toBeInTheDocument();
    expect(within(ampPrinciple).getByText("常见：蓝牙音箱、手机、电视、便携设备和高效率大功率功放。")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Class A" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const classAChart = screen.getByRole("img", { name: "Class A 功放图解" });
    expect(classAChart).toBeInTheDocument();
    expect(within(classAChart).getByText("线性连续输出")).toBeInTheDocument();
    expect(screen.getByText(/Class A：器件几乎一直导通，线性好但效率低/)).toBeInTheDocument();
    const linearOutput = classAChart.querySelector(".amp-output-wave")!.getAttribute("d");
    ampPrinciple = screen.getByRole("region", { name: "Class A 基本原理" });
    expect(within(ampPrinciple).getByText(/输出器件始终处在导通区/)).toBeInTheDocument();
    expect(within(ampPrinciple).getByText(/正常工作范围内没有推挽交接造成的交越失真/)).toBeInTheDocument();
    expect(within(ampPrinciple).getByText("注意：静态电流大，效率低，发热明显。")).toBeInTheDocument();
    expect(within(ampPrinciple).getByText("常见：小功率高保真、耳放、前级或偏重音质的线性电路。")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Class AB" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const classAbChart = screen.getByRole("img", { name: "Class AB 功放图解" });
    expect(classAbChart).toBeInTheDocument();
    expect(within(classAbChart).getByText("正负半周交替输出")).toBeInTheDocument();
    expect(screen.getByText(/Class AB：正负半周分担输出，效率和失真折中/)).toBeInTheDocument();
    expect(classAbChart.querySelector(".amp-output-wave")).toHaveAttribute("d", linearOutput);
    ampPrinciple = screen.getByRole("region", { name: "Class AB 基本原理" });
    expect(within(ampPrinciple).getByText(/正半周和负半周主要由上下两组输出器件分担/)).toBeInTheDocument();
    expect(within(ampPrinciple).getByText("优势：比 Class A 效率高，又比纯 B 类更容易控制交越失真。")).toBeInTheDocument();
    expect(within(ampPrinciple).getByText("注意：偏置设置不好会有交越失真，仍有一定发热。")).toBeInTheDocument();
    expect(within(ampPrinciple).getByText("常见：传统音箱功放、车载功放和较多线性功放。")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "扬声器单元" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const speakerChart = screen.getByRole("img", { name: "动圈扬声器结构图" });
    expect(speakerChart).toBeInTheDocument();
    expect(within(speakerChart).getByText("从左到右：电流输入 → 音圈受力 → 振膜运动 → 空气声波")).toBeInTheDocument();
    expect(within(speakerChart).getByText("这张图看的是电能如何变成机械运动和声波")).toBeInTheDocument();
    expect(within(speakerChart).getByText("电流输入")).toBeInTheDocument();
    expect(within(speakerChart).getByText("音圈受力")).toBeInTheDocument();
    expect(within(speakerChart).getByText("振膜运动")).toBeInTheDocument();
    expect(within(speakerChart).getByText("空气声波")).toBeInTheDocument();
    expect(Number(within(speakerChart).getByText("电流在磁场中产生推/拉力").getAttribute("y"))).toBeGreaterThan(320);
    expect(Number(within(speakerChart).getByText("振膜前后运动，压缩/稀疏空气").getAttribute("y"))).toBeGreaterThan(344);

    await user.click(screen.getByRole("button", { name: "箱体与分频" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const enclosureChart = screen.getByRole("img", { name: "箱体与分频图解" });
    expect(enclosureChart).toBeInTheDocument();
    expect(within(enclosureChart).getByText("从左到右：全频信号 → 分频器 → 低音/高音单元 → 箱体声学")).toBeInTheDocument();
    expect(within(enclosureChart).getByText("分频器决定谁负责低频、谁负责高频")).toBeInTheDocument();
    expect(within(enclosureChart).getByText("全频信号")).toBeInTheDocument();
    expect(within(enclosureChart).getByText("分频器")).toBeInTheDocument();
    expect(within(enclosureChart).getByText("低频通路")).toBeInTheDocument();
    expect(within(enclosureChart).getByText("高频通路")).toBeInTheDocument();
    expect(within(enclosureChart).getByText("箱体低频响应")).toBeInTheDocument();
    expect(Number(within(enclosureChart).getByText("箱体低频响应").getAttribute("x"))).toBeLessThan(646);
    expect(Number(within(enclosureChart).getByText("密闭 / 倒相会影响低频").getAttribute("y"))).toBeGreaterThan(346);
    expect(Number(within(enclosureChart).getByText("腔体容积会改变共振").getAttribute("y"))).toBeGreaterThan(
      Number(within(enclosureChart).getByText("密闭 / 倒相会影响低频").getAttribute("y")) + 16
    );

    await user.click(screen.getByRole("button", { name: "T/S 参数" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const tsChart = screen.getByRole("img", { name: "Thiele-Small 参数与箱体关系图" });
    expect(tsChart).toBeInTheDocument();
    expect(within(tsChart).getByText("Fs")).toBeInTheDocument();
    expect(within(tsChart).getByText("Qts")).toBeInTheDocument();
    expect(within(tsChart).getByText("Vas")).toBeInTheDocument();
    expect(within(tsChart).getByText("箱体计算")).toBeInTheDocument();
    expect(within(tsChart).getByText("密闭箱")).toBeInTheDocument();
    expect(within(tsChart).getByText("倒相箱")).toBeInTheDocument();
    expect(tsChart.querySelector("#ampMatchArrow")).toBeInTheDocument();
    expect(screen.getByText(/Qts 较低的单元更常用于倒相箱/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "分频阶数" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const crossoverChart = screen.getByRole("img", { name: "分频阶数与相位对齐图" });
    expect(crossoverChart).toBeInTheDocument();
    expect(within(crossoverChart).getByText("一阶")).toBeInTheDocument();
    expect(within(crossoverChart).getByText("6 dB/oct")).toBeInTheDocument();
    expect(within(crossoverChart).getByText("二阶")).toBeInTheDocument();
    expect(within(crossoverChart).getByText("12 dB/oct")).toBeInTheDocument();
    expect(within(crossoverChart).getByText("四阶")).toBeInTheDocument();
    expect(within(crossoverChart).getByText("24 dB/oct")).toBeInTheDocument();
    expect(within(crossoverChart).getByText("相位对齐")).toBeInTheDocument();
    const responses = [...crossoverChart.querySelectorAll(".amp-crossover-slope")].map(path =>
      [...path.getAttribute("d")!.matchAll(/[ML] ([\d.]+) ([\d.]+)/g)].map(match => [Number(match[1]), Number(match[2])])
    );
    responses.forEach((points, index) => {
      expect(points).toHaveLength(121);
      expect(points[60][0]).toBe(257);
      expect(points[60][1]).toBeCloseTo(100 + 10 * Math.log10(2) * 3.5, 1);
      const order = [1, 2, 4][index];
      expect(points[120][1]).toBeCloseTo(100 + Math.min(72, 10 * Math.log10(1 + 8 ** (2 * order))) * 3.5, 1);
    });
    expect(screen.getByText(/分频不是简单切一刀/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "主动 / 被动分频" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const activePassiveChart = screen.getByRole("img", { name: "主动分频与被动分频对比图" });
    expect(activePassiveChart).toBeInTheDocument();
    expect(within(activePassiveChart).getByText("主动分频：先分频，再分别功放")).toBeInTheDocument();
    expect(within(activePassiveChart).getByText("被动分频：先功放，再用 L/C/R 分给单元")).toBeInTheDocument();
    expect(within(activePassiveChart).getByText("优点：延迟/EQ/限幅/保护精确")).toBeInTheDocument();
    expect(within(activePassiveChart).getByText("优点：结构简单，一路功放即可")).toBeInTheDocument();
    expect(activePassiveChart.querySelector("#enclosureFlowArrow")).toBeInTheDocument();
    expect(activePassiveChart.querySelector('path[d="M 196 112 V 176 H 220"]')).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "线阵列" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const lineArrayChart = screen.getByRole("img", { name: "线阵列扬声器覆盖控制图" });
    expect(lineArrayChart).toBeInTheDocument();
    expect(within(lineArrayChart).getByText("线阵列通过多个单元的叠加控制垂直覆盖")).toBeInTheDocument();
    expect(within(lineArrayChart).getByText("目标覆盖区")).toBeInTheDocument();
    expect(within(lineArrayChart).getByText("减少垂直扩散")).toBeInTheDocument();
    expect(within(lineArrayChart).getByText("延迟 / 电平 / 角度")).toBeInTheDocument();
    expect(screen.getByText(/线阵列常用于大型扩声/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "匹配关系" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const matchingChart = screen.getByRole("img", { name: "功放扬声器匹配图" });
    expect(matchingChart).toBeInTheDocument();
    expect(within(matchingChart).getByText("不是信号流，而是三个参数共同决定结果")).toBeInTheDocument();
    expect(within(matchingChart).getByText("功率")).toBeInTheDocument();
    expect(within(matchingChart).getByText("阻抗")).toBeInTheDocument();
    expect(within(matchingChart).getByText("灵敏度")).toBeInTheDocument();
    expect(within(matchingChart).getByText("功率").getAttribute("x")).toBe(
      within(matchingChart).getByText("阻抗").getAttribute("x")
    );
    expect(within(matchingChart).getByText("功率").getAttribute("x")).toBe(
      within(matchingChart).getByText("灵敏度").getAttribute("x")
    );
    expect(within(matchingChart).getByText("实际声压")).toBeInTheDocument();
    expect(within(matchingChart).getByText("失真 / 保护风险")).toBeInTheDocument();
    expect(Number(within(matchingChart).getByText("失真 / 保护风险").getAttribute("y"))).toBeLessThan(244);
    expect(Number(within(matchingChart).getByText("超出电压余量会削波；低阻抗可能触发过流").getAttribute("y"))).toBeLessThan(286);
    expect(Number(within(matchingChart).getByText("目标：够响、不破音、不过热").getAttribute("y"))).toBeGreaterThan(348);
  });

  it("does not render audible amplifier speaker effect demos", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /功放与扬声器/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      screen.getByRole("button", {
        name: "打开功放与扬声器实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "功放与扬声器实验室" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Class D 功放图解" })).toBeInTheDocument();
    expect(screen.queryByRole("complementary", { name: "功放扬声器音效演示" })).not.toBeInTheDocument();
    expect(screen.queryByText("可听音效演示")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "播放音效" })).not.toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: "效果强度" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "削波失真" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "查看削波失真说明" })).not.toBeInTheDocument();
  });

  it("places digital audio interfaces as a separate hardware topic", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const categoriesRegion = screen.getByRole("region", { name: "知识分类" });
    await user.click(within(categoriesRegion).getByRole("button", { name: /音频硬件/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const topicGrid = screen.getByTestId("topic-grid");
    expect(within(topicGrid).getByText("数字音频接口 / 传输协议")).toBeInTheDocument();

    await user.click(within(topicGrid).getByRole("button", { name: /数字音频接口 \/ 传输协议/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "数字音频接口 / 传输协议" });
    expect(within(details).getByText(/数字音频基础解决的是如何得到 PCM/)).toBeInTheDocument();
    expect(within(details).queryByRole("region", { name: "当前模块在音频链路中的位置" })).not.toBeInTheDocument();
    expect(within(details).getByRole("table", { name: "五种接口，先按连接对象区分" })).toBeInTheDocument();
    expect(within(details).getByText("48,000 × 24 × 2 = 2.304 Mbit/s")).toBeInTheDocument();
    expect(within(details).getByText("48,000 × 2 × 32 = 3.072 MHz")).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "I2S / IIS / I²S" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "TDM" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "PDM" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "SPDIF" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "USB Audio" })).toBeInTheDocument();
    expect(within(details).getByRole("button", { name: "打开数字音频接口实验室" })).toBeInTheDocument();
  });

  it("lets readers compare digital audio interfaces and timing relationships", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /数字音频接口 \/ 传输协议/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      screen.getByRole("button", {
        name: "打开数字音频接口实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "数字音频接口实验室" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "接口速览" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "I2S 多通道与 TDM 对比" })).not.toBeInTheDocument();
    const i2sChart = screen.getByRole("img", { name: "I2S 时序图" });
    expect(i2sChart).toBeInTheDocument();
    expect(within(i2sChart).getByText("L: bit23 → bit0")).toBeInTheDocument();
    expect(within(i2sChart).getByText("R: bit23 → bit0")).toBeInTheDocument();
    expect(i2sChart.querySelectorAll('[data-bit="padding"]')).toHaveLength(16);
    expect(i2sChart.querySelector('[data-cycles]')).toHaveAttribute("data-cycles", "64");
    expect(screen.getByText("BCLK = 48000 Hz × 2 slots × 32 bit ÷ 1,000,000 = 3.072 MHz / SD")).toBeInTheDocument();
    expect(screen.getByText("MCLK 配置 256fs：48000 Hz × 256 ÷ 1,000,000 = 12.288 MHz")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Slot 宽度" })).toHaveValue("32");
    fireEvent.change(screen.getByRole("slider", { name: "位深" }), { target: { value: "16" } });
    fireEvent.change(screen.getByRole("slider", { name: "通道数" }), { target: { value: "8" } });
    expect(screen.getByText("BCLK = 48000 Hz × 2 slots × 32 bit ÷ 1,000,000 = 3.072 MHz / SD")).toBeInTheDocument();
    const multichannelI2sChart = screen.getByRole("img", { name: "I2S 时序图" });
    for (const line of ["SD0", "SD1", "SD2", "SD3"]) {
      expect(within(multichannelI2sChart).getByText(line)).toBeInTheDocument();
    }
    expect(within(multichannelI2sChart).getByText("SD3: CH7")).toBeInTheDocument();
    expect(within(multichannelI2sChart).getByText("SD3: CH8")).toBeInTheDocument();
    expect(multichannelI2sChart.querySelectorAll("[data-bit]")).toHaveLength(256);
    expect(multichannelI2sChart.querySelectorAll('[data-bit="padding"]')).toHaveLength(128);

    await user.click(screen.getByRole("button", { name: "TDM" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("img", { name: "TDM 时隙图" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Slot 宽度" })).toHaveValue("32");
    expect(screen.getByText("BCLK = 48000 Hz × 8 slots × 32 bit ÷ 1,000,000 = 12.288 MHz")).toBeInTheDocument();
    expect(screen.getByText("协议：TDM 多通道时分复用")).toBeInTheDocument();
    expect(screen.getByText("8 个 slot 共用一条 SD 数据线")).toBeInTheDocument();
    expect(screen.getByText("FS 帧同步：新一帧从这里开始")).toBeInTheDocument();
    expect(screen.getByText("一帧 = 8 个 slot")).toBeInTheDocument();
    expect(screen.getByText("每个 slot 内仍按 MSB → LSB 传一个采样字")).toBeInTheDocument();
    expect(screen.getByText("SD 串行数据拆回多声道")).toBeInTheDocument();
    expect(screen.getByText("slot 宽度可以大于有效位深，多余 bit 通常补 0")).toBeInTheDocument();
    expect(screen.getByText("slot 顺序两端必须一致，否则 CH1/CH2 会错位")).toBeInTheDocument();
    expect(screen.getByText(/Slot 1/)).toBeInTheDocument();
    expect(screen.getByText(/Slot 8/)).toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox", { name: "Slot 宽度" }), "16");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByText("BCLK = 48000 Hz × 8 slots × 16 bit ÷ 1,000,000 = 6.144 MHz")).toBeInTheDocument();
    expect(within(screen.getByRole("img", { name: "TDM 时隙图" })).getAllByText("16+0")).toHaveLength(8);
    fireEvent.change(screen.getByRole("slider", { name: "位深" }), { target: { value: "24" } });
    expect(screen.getByRole("combobox", { name: "Slot 宽度" })).toHaveValue("24");
    await user.selectOptions(screen.getByRole("combobox", { name: "Slot 宽度" }), "32");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(within(screen.getByRole("img", { name: "TDM 时隙图" })).getAllByText("24+8")).toHaveLength(8);
    fireEvent.change(screen.getByRole("slider", { name: "位深" }), { target: { value: "16" } });
    expect(within(screen.getByRole("img", { name: "TDM 时隙图" })).getAllByText("16+16")).toHaveLength(8);
    expect(screen.getByText("BCLK = 48000 Hz × 8 slots × 32 bit ÷ 1,000,000 = 12.288 MHz")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("slider", { name: "位深" }), { target: { value: "24" } });
    await user.selectOptions(screen.getByRole("combobox", { name: "Slot 宽度" }), "16");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("slider", { name: "位深" })).toHaveValue("16");
    expect(screen.getByRole("button", { name: "TDM" })).toHaveAttribute("aria-pressed", "true");

    await user.selectOptions(screen.getByRole("combobox", { name: "MCLK 倍频" }), "512");
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByText("MCLK 配置 512fs：48000 Hz × 512 ÷ 1,000,000 = 24.576 MHz")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "PDM" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("img", { name: "PDM 到 PCM 转换图" })).toBeInTheDocument();
    expect(screen.getByText("协议：PDM 数字麦克风")).toBeInTheDocument();
    expect(screen.getByText("模拟声音电压")).toBeInTheDocument();
    expect(screen.getByText("Σ-Δ 调制器")).toBeInTheDocument();
    expect(screen.getByText("脉冲密度表示幅度")).toBeInTheDocument();
    expect(screen.getByText("1 更多 = 电平更偏正")).toBeInTheDocument();
    expect(screen.getByText("1-bit 高速脉冲密度流")).toBeInTheDocument();
    expect(screen.getByText("低通 + 抽取")).toBeInTheDocument();
    expect(screen.getByText("PDM 高速 1-bit 流 → PCM 多 bit 采样值")).toBeInTheDocument();
    expect(screen.getByText("抽取滤波后变成 PCM")).toBeInTheDocument();
    expect(screen.getByText("PDM 时钟 ≈ 目标采样率 × 抽取倍数")).toBeInTheDocument();
    expect(screen.getByText("48 kHz PCM 常见：3.072 MHz PDM = 48 kHz × 64")).toBeInTheDocument();
    expect(screen.getByText("数字麦的 PDM 时钟通常由主控或 Codec 提供，不等于 CPU 主频")).toBeInTheDocument();
    const pdmChart = screen.getByRole("img", { name: "PDM 到 PCM 转换图" });
    expect(
      Number(within(pdmChart).getByText("抽取滤波后变成 PCM").getAttribute("y"))
    ).toBeGreaterThan(Number(within(pdmChart).getByText("PDM 高速 1-bit 流 → PCM 多 bit 采样值").getAttribute("y")) + 16);
    expect(screen.queryByRole("slider", { name: "采样率" })).not.toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: "位深" })).not.toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: "通道数" })).not.toBeInTheDocument();
    expect(screen.queryByText(/BCLK =/)).not.toBeInTheDocument();
    expect(screen.queryByText(/BCLK 6\.144 MHz/)).not.toBeInTheDocument();
    expect(screen.queryByText(/MCLK 配置/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "SPDIF" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("img", { name: "SPDIF 设备链路图" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "SPDIF 同轴光纤线示例图" })).toHaveAttribute(
      "href",
      "/audio-technology-sharing/images/spdif-line.png"
    );
    expect(screen.getByText("SPDIF 线缆示例")).toBeInTheDocument();
    expect(screen.getByText("同轴或光纤用于设备之间传数字音频")).toBeInTheDocument();
    expect(screen.getByText("嵌入式时钟 + 双相标记编码")).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: "采样率" })).not.toBeInTheDocument();
    expect(screen.queryByText(/BCLK =/)).not.toBeInTheDocument();
    expect(screen.queryByText(/MCLK 配置/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "USB Audio" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("img", { name: "USB Audio 包传输图" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "USB 外置声卡示例图" })).toHaveAttribute(
      "href",
      "/audio-technology-sharing/images/usb-audio-card.png.png"
    );
    expect(screen.getByText("USB 外置声卡示例")).toBeInTheDocument();
    expect(screen.getByText("USB 连接主机，设备提供耳机、麦克风和耳麦一体接口")).toBeInTheDocument();
    expect(screen.getByText("音频样本被装入 USB 等时包")).toBeInTheDocument();
    expect(screen.getByText("异步播放示例：设备向主机反馈速率")).toBeInTheDocument();
    const usbChart = screen.getByRole("img", { name: "USB Audio 包传输图" });
    expect(usbChart.querySelector("marker#interfaceArrow")).toBeInTheDocument();
    expect(usbChart.querySelector('path[d="M 542 366 L 560 366"]')).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: "采样率" })).not.toBeInTheDocument();
    expect(screen.queryByText(/BCLK =/)).not.toBeInTheDocument();
    expect(screen.queryByText(/MCLK 配置/)).not.toBeInTheDocument();
  });

  it("opens ADC and DAC demonstrations from digital audio and returns to its guide", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /^音频基础 数字音频基础/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "打开采样、量化与编码实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "ADC · Analog → PCM" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("slider", { name: "位深" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "DAC · PCM → Analog" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const dac = screen.getByRole("img", { name: "DAC 重建图" });
    const hold = dac.querySelector(".codec-step-path")!.getAttribute("d");
    const output = dac.querySelector(".codec-reconstruction-path")!.getAttribute("d");
    fireEvent.change(screen.getByRole("slider", { name: "滤波时间常数" }), { target: { value: "100" } });
    expect(dac.querySelector(".codec-reconstruction-path")!.getAttribute("d")).not.toBe(output);
    expect(dac.querySelector(".codec-step-path")!.getAttribute("d")).toBe(hold);
    await user.click(screen.getByRole("button", { name: "返回详细内容" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: "数字音频基础" })).toBeInTheDocument();
  });

  it("expands microphone knowledge with detailed hardware concepts and a lab entry", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /^音频硬件 麦克风/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "麦克风" });
    expect(within(details).getByText(/麦克风把声压变化转换成电信号/)).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "把参数放回采集场景" })).toBeInTheDocument();
    expect(within(details).getByRole("heading", { name: "输出如何接入系统" })).toBeInTheDocument();
    expect(within(details).getByText(/普通被动动圈不需供电/)).toBeInTheDocument();
    expect(within(details).queryByRole("heading", { name: "动圈麦克风" })).not.toBeInTheDocument();
    expect(within(details).queryByRole("heading", { name: "最大 SPL" })).not.toBeInTheDocument();
    expect(within(details).getByRole("region", { name: "麦克风实物与剖面图解" })).toBeInTheDocument();
    expect(within(details).getByRole("button", { name: "打开麦克风实验室" })).toBeInTheDocument();
    const sections = within(details).getAllByRole("heading", { level: 2 }).map(heading => heading.textContent);
    expect(sections.slice(0, 6)).toEqual([
      "先建立硬件链路", "从实物看懂换能", "观察指向性与距离", "输出如何接入系统", "用四个参数读懂规格", "把参数放回采集场景"
    ]);
    expect(within(details).queryByLabelText("当前模块在音频链路中的位置")).not.toBeInTheDocument();
    expect(within(details).getByRole("table", { name: "输出如何接入系统" }).querySelectorAll("tbody tr")).toHaveLength(3);
    expect(within(details).getByRole("table", { name: "用四个参数读懂规格" }).querySelectorAll("tbody tr")).toHaveLength(4);
    expect(within(details).getByText(/不是音质排名/)).toBeInTheDocument();
  });

  it("keeps microphone pickup visual without synthetic playback", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /^音频硬件 麦克风/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      screen.getByRole("button", {
        name: "打开麦克风实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "麦克风指向性与拾音实验室" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "麦克风指向性极坐标图" })).toBeInTheDocument();
    expect(screen.getByText(/内点：方向响应幅度/)).toBeInTheDocument();
    expect(screen.getByText("-90°")).toBeInTheDocument();
    expect(screen.getByText("指向性：心形")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "8 字形" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    fireEvent.change(screen.getByRole("slider", { name: "声源角度" }), {
      target: { value: "90" }
    });
    fireEvent.change(screen.getByRole("slider", { name: "拾音距离" }), {
      target: { value: "2.5" }
    });
    fireEvent.change(screen.getByRole("slider", { name: "前级增益" }), {
      target: { value: "82" }
    });

    expect(screen.getByText("指向性：8 字形")).toBeInTheDocument();
    expect(within(screen.getByLabelText("拾音教学结果")).getByText("角度").nextElementSibling).toHaveTextContent("90°");
    expect(within(screen.getByLabelText("拾音教学结果")).getByText("距离").nextElementSibling).toHaveTextContent("2.5 m");
    expect(within(screen.getByLabelText("拾音教学结果")).getByText("增益旋钮").nextElementSibling).toHaveTextContent("82%");

    expect(screen.queryByRole("button", { name: "播放拾音示例" })).not.toBeInTheDocument();
  });

  it("visualizes analog, digital, vocal, and array microphone working principles", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /^音频硬件 麦克风/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      screen.getByRole("button", {
        name: "打开麦克风实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "麦克风工作原理" })).toBeInTheDocument();
    const electretDiagram = screen.getByRole("img", { name: "模拟驻极体咪头工作原理图" });
    expect(electretDiagram).toBeInTheDocument();
    expect(screen.getByText(/驻极体材料预先带电/)).toBeInTheDocument();
    expect(screen.getAllByText("输出：模拟电压").length).toBeGreaterThan(0);
    const numericFlow = screen.getByRole("region", { name: "麦克风数值链路" });
    expect(numericFlow.closest(".mic-principle-visual")).toBeTruthy();
    expect(electretDiagram.compareDocumentPosition(numericFlow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(numericFlow).getByText("教学近似：-44 dBV/Pa，20 dB 前级，1 Vrms ADC 满量程")).toBeInTheDocument();
    expect(within(numericFlow).getByText("输入声压：94 dBSPL")).toBeInTheDocument();
    expect(within(numericFlow).getByText("声压：1.000 Pa")).toBeInTheDocument();
    expect(within(numericFlow).getByText("JFET 输出")).toBeInTheDocument();
    expect(within(numericFlow).getByText("6.31 mVrms")).toBeInTheDocument();
    expect(within(numericFlow).getByText("20 dB 前级后")).toBeInTheDocument();
    expect(within(numericFlow).getByText("63.10 mVrms")).toBeInTheDocument();
    expect(within(numericFlow).getByRole("status")).toHaveTextContent("约 -24.0 dBFS");

    fireEvent.change(screen.getByRole("slider", { name: "工作原理输入声压" }), {
      target: { value: "114" }
    });

    expect(within(numericFlow).getByText("输入声压：114 dBSPL")).toBeInTheDocument();
    expect(within(numericFlow).getByText("声压：10.000 Pa")).toBeInTheDocument();
    expect(within(numericFlow).getByText("63.10 mVrms")).toBeInTheDocument();
    expect(within(numericFlow).getByText("631.00 mVrms")).toBeInTheDocument();
    expect(within(numericFlow).getByRole("status")).toHaveTextContent("约 -4.0 dBFS");

    await user.click(screen.getByRole("button", { name: "数字 MEMS 麦" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("img", { name: "数字 MEMS 麦工作原理图" })).toBeInTheDocument();
    expect(screen.getByText(/Σ-Δ 调制输出 PDM/)).toBeInTheDocument();
    expect(screen.getAllByText("输出：PDM / I2S").length).toBeGreaterThan(0);
    expect(within(numericFlow).getByText(/数字 MEMS 在 94 dB SPL 时约 -26 dBFS/)).toBeInTheDocument();
    expect(within(numericFlow).getByText("PDM 1-bit 流")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "动圈话筒" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("img", { name: "动圈话筒工作原理图" })).toBeInTheDocument();
    expect(screen.getByText(/线圈在磁场中随声音运动/)).toBeInTheDocument();
    expect(within(numericFlow).getByText(/动圈约 -54 dBV\/Pa/)).toBeInTheDocument();
    expect(within(numericFlow).getByText("音圈感应")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "多麦阵列" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const arrayDiagram = screen.getByRole("img", { name: "多麦阵列工作原理图" });
    expect(arrayDiagram).toBeInTheDocument();
    expect(arrayDiagram.querySelectorAll(".mic-array-capsule")).toHaveLength(4);
    expect(arrayDiagram.querySelectorAll("path.mic-signal-line[d*='404']")).toHaveLength(4);
    expect(screen.getByText(/延时对齐并加权求和/)).toBeInTheDocument();
    expect(screen.getAllByText("输出：增强后的目标声").length).toBeGreaterThan(0);
    expect(within(numericFlow).getByText(/理想四麦等权平均/)).toBeInTheDocument();
    expect(within(numericFlow).getByText("对齐后等权平均")).toBeInTheDocument();
  });

  it("expands listening perception with metrics and an audio effects lab", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /听感与指标/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    const details = screen.getByRole("main", { name: "听感与指标" });
    expect(within(details).queryByRole("heading", { name: "响度" })).not.toBeInTheDocument();
    expect(within(details).getByRole("button", { name: "打开听感与指标实验室" })).toBeInTheDocument();

    const page = screen.getByRole("main", { name: "听感与指标" });
    expect(within(page).getByRole("heading", { name: "从听到的问题，找到测量入口" })).toBeInTheDocument();
    expect(within(page).getByText("SNR = 20 log10(Srms / Nrms) dB")).toBeInTheDocument();
    expect(within(page).getByText("THD = √(V2² + … + Vn²) / V1 × 100%")).toBeInTheDocument();
    expect(within(page).getByRole("list", { name: "听感评价流程" })).toBeInTheDocument();
    expect(within(page).getByRole("button", { name: /打开听感与指标实验室/ })).toBeInTheDocument();
  });

  it("lets readers compare listening effects with generated audio examples", async () => {
    const oscillator = {
      setPeriodicWave: vi.fn(),
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      frequency: { setValueAtTime: vi.fn() },
      type: "sine"
    };
    const gain = {
      connect: vi.fn(),
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn()
      }
    };
    const biquadFilter = {
      connect: vi.fn(),
      frequency: { setValueAtTime: vi.fn() },
      gain: { setValueAtTime: vi.fn() },
      Q: { setValueAtTime: vi.fn() },
      type: "peaking"
    };
    const stereoPanner = {
      connect: vi.fn(),
      pan: { setValueAtTime: vi.fn() }
    };
    const audioContext = {
      currentTime: 0,
      destination: {},
      createOscillator: vi.fn(() => oscillator),
      createPeriodicWave: vi.fn(() => ({})),
      createGain: vi.fn(() => gain),
      createBiquadFilter: vi.fn(() => biquadFilter),
      createStereoPanner: vi.fn(() => stereoPanner),
      close: vi.fn()
    };
    const AudioContextMock = vi.fn(() => audioContext);
    Object.defineProperty(window, "AudioContext", {
      configurable: true,
      value: AudioContextMock
    });

    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /听感与指标/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "听感与指标" })).getByRole("button", {
        name: "打开听感与指标实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "听感与指标实验室" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "听感与指标效果图" })).toBeInTheDocument();
    expect(screen.getByText("指标：频响曲线")).toBeInTheDocument();
    expect(screen.getByText(/明亮：提升高频能量/)).toBeInTheDocument();
    expect(screen.getByTestId("listening-metric-response")).toBeInTheDocument();
    expect(screen.getByTestId("listening-clean-wave")).toHaveClass("listening-clean-wave");
    expect(screen.getByTestId("listening-processed-wave")).toHaveClass("listening-processed-wave");
    expect(screen.getByTestId("listening-frequency-x-axis")).toBeInTheDocument();
    expect(screen.getByTestId("listening-level-y-axis")).toBeInTheDocument();
    expect(screen.getByTestId("listening-clean-time-axis")).toBeInTheDocument();
    expect(screen.getByTestId("listening-clean-amplitude-axis")).toBeInTheDocument();
    expect(screen.getByTestId("listening-processed-time-axis")).toBeInTheDocument();
    expect(screen.getByTestId("listening-processed-amplitude-axis")).toBeInTheDocument();
    expect(screen.getByText("横轴：频率")).toBeInTheDocument();
    expect(screen.getByText("纵轴：增益 dB")).toBeInTheDocument();
    expect(screen.getAllByText("横轴：时间")).toHaveLength(2);
    expect(screen.getAllByText("纵轴：幅度")).toHaveLength(2);
    expect(screen.getByText("低频")).toBeInTheDocument();
    expect(screen.getByText("中频")).toBeInTheDocument();
    expect(screen.getByText("高频")).toBeInTheDocument();
    expect(screen.getByText("+18 dB")).toBeInTheDocument();
    expect(screen.getByText("0 dB")).toBeInTheDocument();
    expect(screen.getByText("-18 dB")).toBeInTheDocument();
    expect(screen.getByText("高频提升区")).toBeInTheDocument();
    expect(screen.getByTestId("listening-tone-emphasis-band")).toHaveClass("listening-tone-emphasis-band");
    const brightMetricPath = screen.getByTestId("listening-metric-response").getAttribute("d");
    const brightProcessedWave = screen.getByTestId("listening-processed-wave").getAttribute("d");

    await user.click(screen.getByRole("button", { name: "浑浊低中频" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByTestId("listening-metric-response")).toBeInTheDocument();
    expect(screen.getByTestId("listening-clean-wave")).toBeInTheDocument();
    expect(screen.getByText("低中频堆积区")).toBeInTheDocument();
    expect(screen.getByTestId("listening-metric-response").getAttribute("d")).not.toEqual(brightMetricPath);
    expect(screen.getByTestId("listening-processed-wave").getAttribute("d")).not.toEqual(brightProcessedWave);

    await user.click(screen.getByRole("button", { name: "明亮高频" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(AudioContextMock).toHaveBeenCalled();
    expect(screen.getByText("播放中")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "噪声底噪" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByText("指标：SNR")).toBeInTheDocument();
    expect(screen.getByText(/底噪：在信号下方加入持续噪声/)).toBeInTheDocument();
    expect(screen.getByTestId("listening-noise-band")).toHaveClass("listening-noise-band");
    expect(screen.getByTestId("listening-noise-signal")).toHaveClass("listening-metric-path");
    expect(screen.getByTestId("listening-noisy-signal")).toHaveClass("listening-noisy-signal");
    expect(screen.getByRole("img", { name: "SNR 良好与较差波形对比图" })).toBeInTheDocument();
    expect(screen.getByTestId("snr-good-wave")).toHaveClass("listening-snr-good-wave");
    expect(screen.getByTestId("snr-poor-wave")).toHaveClass("listening-snr-poor-wave");
    expect(screen.getByText("SNR 良好：信号明显高于噪声底")).toBeInTheDocument();
    expect(screen.getByText("SNR 较差：噪声底接近有效信号")).toBeInTheDocument();
    expect(Number(screen.getByTestId("listening-noise-floor-label").getAttribute("y"))).toBeGreaterThan(
      Number(screen.getByTestId("listening-axis-guide-label").getAttribute("y")) + 20
    );
    const noiseBandBefore = screen.getByTestId("listening-noise-band").getAttribute("d");
    const noiseSignalBefore = screen.getByTestId("listening-noise-signal").getAttribute("d");
    const noisySignalBefore = screen.getByTestId("listening-noisy-signal").getAttribute("d");

    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "75" }
    });

    expect(screen.getByText("效果强度：75%")).toBeInTheDocument();
    expect(screen.getByTestId("listening-noise-band").getAttribute("d")).not.toEqual(noiseBandBefore);
    expect(screen.getByTestId("listening-noise-signal").getAttribute("d")).toEqual(noiseSignalBefore);
    expect(screen.getByTestId("listening-noisy-signal").getAttribute("d")).not.toEqual(noisySignalBefore);

    await user.click(screen.getByRole("button", { name: "谐波失真" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "45" }
    });
    expect(screen.getByText("纯净基波输入")).toBeInTheDocument();
    expect(screen.getByText("基波 + 谐波叠加输出")).toBeInTheDocument();
    expect(screen.getByTestId("listening-clean-wave")).toHaveClass("listening-clean-wave");
    expect(screen.getByTestId("listening-harmonic-sum")).toHaveClass("listening-processed-wave");
    expect(screen.getByTestId("listening-harmonic-2")).toHaveClass("listening-harmonic-component");
    expect(screen.getByTestId("listening-harmonic-3")).toHaveClass("listening-harmonic-component");
    expect(screen.getByTestId("listening-harmonic-5")).toHaveClass("listening-harmonic-component");
    expect(screen.getByTestId("listening-harmonic-7")).toBeInTheDocument();
    const harmonicSumBefore = screen.getByTestId("listening-harmonic-sum").getAttribute("d");

    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "95" }
    });
    expect(screen.getByText("1f + 2f + 3f + 5f + 7f")).toBeInTheDocument();
    expect(screen.getByTestId("listening-harmonic-7")).toHaveClass("listening-harmonic-component");
    expect(screen.getByTestId("listening-harmonic-sum").getAttribute("d")).not.toEqual(harmonicSumBefore);

    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "55" }
    });

    await user.click(screen.getByRole("button", { name: "动态压缩" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByText("输入波形")).toBeInTheDocument();
    expect(screen.getByText("压缩后波形")).toBeInTheDocument();
    expect(screen.getByText("阈值")).toBeInTheDocument();
    expect(screen.getByText("增益衰减")).toBeInTheDocument();
    expect(screen.getByTestId("listening-compression-threshold-positive")).toBeInTheDocument();
    expect(screen.getByTestId("listening-compression-threshold-negative")).toBeInTheDocument();
    const compressedEnvelopeBefore = screen.getByTestId("listening-compressed-envelope").getAttribute("d");
    const inputWaveformBefore = screen.getByTestId("listening-input-envelope").getAttribute("d");
    const thresholdBefore = screen.getByTestId("listening-compression-threshold-positive").getAttribute("y1");
    expect(screen.getByTestId("listening-input-envelope")).toBeInTheDocument();
    expect(screen.getByTestId("listening-compressed-envelope")).toBeInTheDocument();
    expect(screen.getByTestId("listening-input-envelope")).toHaveClass("listening-envelope-input");
    expect(screen.getByTestId("listening-compressed-envelope")).toHaveClass("listening-envelope-output");
    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "95" }
    });
    expect(screen.getByTestId("listening-input-envelope").getAttribute("d")).toEqual(inputWaveformBefore);
    expect(screen.getByTestId("listening-compressed-envelope").getAttribute("d")).not.toEqual(compressedEnvelopeBefore);
    expect(screen.getByTestId("listening-compression-threshold-positive").getAttribute("y1")).not.toEqual(thresholdBefore);

    await user.click(screen.getByRole("button", { name: "声像偏移" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByTestId("listening-stereo-left")).toHaveClass("listening-stereo-left");
    expect(screen.getByTestId("listening-stereo-right")).toHaveClass("listening-stereo-right");
    expect(screen.getByTestId("listening-stereo-pan-label")).toHaveAttribute("y", "284");
    const leftChannelBefore = screen.getByTestId("listening-stereo-left").getAttribute("d");
    const rightChannelBefore = screen.getByTestId("listening-stereo-right").getAttribute("d");
    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "20" }
    });
    expect(screen.getByTestId("listening-stereo-left").getAttribute("d")).not.toEqual(leftChannelBefore);
    expect(screen.getByTestId("listening-stereo-right").getAttribute("d")).not.toEqual(rightChannelBefore);
    expect(screen.getByTestId("listening-stereo-left").getAttribute("d")).not.toEqual(
      screen.getByTestId("listening-stereo-right").getAttribute("d")
    );
  });

  it("keeps metric definitions in the guide instead of duplicating them in the lab", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /听感与指标/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const details = screen.getByRole("main", { name: "听感与指标" });
    await user.click(within(details).getByRole("button", { name: "打开听感与指标实验室" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    expect(screen.getByRole("heading", { name: "听感与指标实验室" })).toBeInTheDocument();
    expect(screen.getByText(/教学示意，不是仪器测量结果/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /LUFS/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "返回详细内容" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("main", { name: "听感与指标" })).toBeInTheDocument();

    await user.click(within(screen.getByRole("main", { name: "听感与指标" })).getByRole("button", { name: "返回知识库" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(screen.getByRole("region", { name: "主题卡片" })).toBeInTheDocument();
  });

  it("configures distinct audio processing for every listening effect", async () => {
    const createdOscillators: Array<{
      connect: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
      frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
      type: OscillatorType;
    }> = [];
    const createdFilters: Array<{
      connect: ReturnType<typeof vi.fn>;
      frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
      gain: { setValueAtTime: ReturnType<typeof vi.fn> };
      Q: { setValueAtTime: ReturnType<typeof vi.fn> };
      type: BiquadFilterType;
    }> = [];
    const createdPanners: Array<{
      connect: ReturnType<typeof vi.fn>;
      pan: { setValueAtTime: ReturnType<typeof vi.fn> };
    }> = [];
    const createdWaveShapers: Array<{
      connect: ReturnType<typeof vi.fn>;
      curve: Float32Array | null;
      oversample: OverSampleType;
    }> = [];
    const createdCompressors: Array<{
      connect: ReturnType<typeof vi.fn>;
      threshold: { setValueAtTime: ReturnType<typeof vi.fn> };
      knee: { setValueAtTime: ReturnType<typeof vi.fn> };
      ratio: { setValueAtTime: ReturnType<typeof vi.fn> };
      attack: { setValueAtTime: ReturnType<typeof vi.fn> };
      release: { setValueAtTime: ReturnType<typeof vi.fn> };
    }> = [];
    const createdGains: Array<{
      connect: ReturnType<typeof vi.fn>;
      gain: {
        setValueAtTime: ReturnType<typeof vi.fn>;
        linearRampToValueAtTime: ReturnType<typeof vi.fn>;
      };
    }> = [];
    const bufferData = new Float32Array(4410);
    const bufferSource = {
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      buffer: null as AudioBuffer | null,
      loop: false
    };
    const audioContext = {
      currentTime: 0,
      destination: {},
      createPeriodicWave: vi.fn(() => ({})),
      createOscillator: vi.fn(() => {
        const oscillator = {
          setPeriodicWave: vi.fn(),
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
          frequency: { setValueAtTime: vi.fn() },
          type: "sine" as OscillatorType
        };
        createdOscillators.push(oscillator);
        return oscillator;
      }),
      createGain: vi.fn(() => {
        const gain = {
          connect: vi.fn(),
          gain: {
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn()
          }
        };
        createdGains.push(gain);
        return gain;
      }),
      createBiquadFilter: vi.fn(() => {
        const filter = {
          connect: vi.fn(),
          frequency: { setValueAtTime: vi.fn() },
          gain: { setValueAtTime: vi.fn() },
          Q: { setValueAtTime: vi.fn() },
          type: "peaking" as BiquadFilterType
        };
        createdFilters.push(filter);
        return filter;
      }),
      createStereoPanner: vi.fn(() => {
        const panner = {
          connect: vi.fn(),
          pan: { setValueAtTime: vi.fn() }
        };
        createdPanners.push(panner);
        return panner;
      }),
      createWaveShaper: vi.fn(() => {
        const waveShaper = {
          connect: vi.fn(),
          curve: null as Float32Array | null,
          oversample: "none" as OverSampleType
        };
        createdWaveShapers.push(waveShaper);
        return waveShaper;
      }),
      createDynamicsCompressor: vi.fn(() => {
        const compressor = {
          connect: vi.fn(),
          threshold: { setValueAtTime: vi.fn() },
          knee: { setValueAtTime: vi.fn() },
          ratio: { setValueAtTime: vi.fn() },
          attack: { setValueAtTime: vi.fn() },
          release: { setValueAtTime: vi.fn() }
        };
        createdCompressors.push(compressor);
        return compressor;
      }),
      createBuffer: vi.fn(() => ({
        getChannelData: vi.fn(() => bufferData)
      })),
      createBufferSource: vi.fn(() => bufferSource),
      close: vi.fn()
    };
    Object.defineProperty(window, "AudioContext", {
      configurable: true,
      value: vi.fn(() => audioContext)
    });

    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /听感与指标/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "听感与指标" })).getByRole("button", {
        name: "打开听感与指标实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(createdFilters[createdFilters.length - 1]?.type).toBe("highshelf");
    expect(createdFilters[createdFilters.length - 1]?.frequency.setValueAtTime).toHaveBeenLastCalledWith(3600, 0);

    await user.click(screen.getByRole("button", { name: "浑浊低中频" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(createdFilters[createdFilters.length - 1]?.type).toBe("lowshelf");
    expect(createdFilters[createdFilters.length - 1]?.frequency.setValueAtTime).toHaveBeenLastCalledWith(260, 0);

    await user.click(screen.getByRole("button", { name: "噪声底噪" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), { target: { value: "0" } });
    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(audioContext.createBufferSource).toHaveBeenCalled();
    expect(audioContext.createBuffer).toHaveBeenCalledWith(1, 4410, 44100);
    expect(bufferData.some((sample) => sample !== 0)).toBe(true);
    const noiseGain = createdGains[createdGains.length - 1]!;
    Object.assign(noiseGain.gain, { cancelScheduledValues: vi.fn() });
    expect(noiseGain.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0, 0.04);
    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), { target: { value: "80" } });
    expect(noiseGain.gain.setValueAtTime).toHaveBeenLastCalledWith(0.8 * (0.014 + 0.8 * 0.04), 0);

    await user.click(screen.getByRole("button", { name: "谐波失真" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(audioContext.createWaveShaper).toHaveBeenCalled();
    expect(createdWaveShapers[createdWaveShapers.length - 1]?.curve).toBeInstanceOf(Float32Array);
    expect(createdWaveShapers[createdWaveShapers.length - 1]?.oversample).toBe("4x");

    await user.click(screen.getByRole("button", { name: "动态压缩" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(audioContext.createDynamicsCompressor).toHaveBeenCalled();
    expect(createdCompressors[createdCompressors.length - 1]?.ratio.setValueAtTime).toHaveBeenLastCalledWith(expect.any(Number), 0);
    const compressionInputGain = createdGains[createdGains.length - 2];
    const compressionOutputGain = createdGains[createdGains.length - 1];
    expect(compressionInputGain?.connect).toHaveBeenCalledWith(createdCompressors[createdCompressors.length - 1]);
    expect(createdCompressors[createdCompressors.length - 1]?.connect).toHaveBeenCalledWith(compressionOutputGain);
    expect(compressionInputGain?.gain.linearRampToValueAtTime).toHaveBeenCalledWith(expect.any(Number), 0.08);
    expect(compressionInputGain?.gain.linearRampToValueAtTime).toHaveBeenCalledWith(expect.any(Number), 0.4);
    expect(compressionInputGain?.gain.linearRampToValueAtTime).toHaveBeenCalledWith(expect.any(Number), 0.72);
    expect(compressionInputGain?.gain.linearRampToValueAtTime).toHaveBeenCalledWith(expect.any(Number), 1.04);
    expect(compressionInputGain?.gain.linearRampToValueAtTime).toHaveBeenCalledWith(expect.any(Number), 1.22);
    expect(compressionInputGain?.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.0001, 1.5);
    expect(compressionOutputGain?.gain.setValueAtTime).toHaveBeenCalledWith(expect.any(Number), 0);

    await user.click(screen.getByRole("button", { name: "声像偏移" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    expect(createdPanners[createdPanners.length - 1]?.pan.setValueAtTime).toHaveBeenLastCalledWith(expect.any(Number), 0);
  });

  it("changes distortion and compression processing when effect intensity changes", async () => {
    const createdWaveShapers: Array<{
      connect: ReturnType<typeof vi.fn>;
      curve: Float32Array | null;
      oversample: OverSampleType;
    }> = [];
    const createdCompressors: Array<{
      connect: ReturnType<typeof vi.fn>;
      threshold: { setValueAtTime: ReturnType<typeof vi.fn> };
      knee: { setValueAtTime: ReturnType<typeof vi.fn> };
      ratio: { setValueAtTime: ReturnType<typeof vi.fn> };
      attack: { setValueAtTime: ReturnType<typeof vi.fn> };
      release: { setValueAtTime: ReturnType<typeof vi.fn> };
    }> = [];
    const audioContext = {
      currentTime: 0,
      destination: {},
      sampleRate: 44100,
      createOscillator: vi.fn(() => ({
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        frequency: { setValueAtTime: vi.fn() },
        type: "sine" as OscillatorType
      })),
      createGain: vi.fn(() => ({
        connect: vi.fn(),
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn()
        }
      })),
      createBiquadFilter: vi.fn(() => ({
        connect: vi.fn(),
        frequency: { setValueAtTime: vi.fn() },
        gain: { setValueAtTime: vi.fn() },
        Q: { setValueAtTime: vi.fn() },
        type: "peaking" as BiquadFilterType
      })),
      createStereoPanner: vi.fn(() => ({
        connect: vi.fn(),
        pan: { setValueAtTime: vi.fn() }
      })),
      createWaveShaper: vi.fn(() => {
        const waveShaper = {
          connect: vi.fn(),
          curve: null as Float32Array | null,
          oversample: "none" as OverSampleType
        };
        createdWaveShapers.push(waveShaper);
        return waveShaper;
      }),
      createDynamicsCompressor: vi.fn(() => {
        const compressor = {
          connect: vi.fn(),
          threshold: { setValueAtTime: vi.fn() },
          knee: { setValueAtTime: vi.fn() },
          ratio: { setValueAtTime: vi.fn() },
          attack: { setValueAtTime: vi.fn() },
          release: { setValueAtTime: vi.fn() }
        };
        createdCompressors.push(compressor);
        return compressor;
      }),
      createBuffer: vi.fn(() => ({
        getChannelData: vi.fn(() => new Float32Array(4410))
      })),
      createBufferSource: vi.fn(() => ({
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        buffer: null as AudioBuffer | null,
        loop: false
      })),
      close: vi.fn()
    };
    Object.defineProperty(window, "AudioContext", {
      configurable: true,
      value: vi.fn(() => audioContext)
    });

    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /听感与指标/ }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(
      within(screen.getByRole("main", { name: "听感与指标" })).getByRole("button", {
        name: "打开听感与指标实验室"
      })
    );
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "谐波失真" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());

    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "5" }
    });
    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const lowDistortionCurve = createdWaveShapers[createdWaveShapers.length - 1]?.curve;

    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "100" }
    });
    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const highDistortionCurve = createdWaveShapers[createdWaveShapers.length - 1]?.curve;

    expect(lowDistortionCurve?.[384]).toBeGreaterThan(0.45);
    expect(highDistortionCurve?.[384]).toBeGreaterThan(lowDistortionCurve?.[384] ?? 0);

    await user.click(screen.getByRole("button", { name: "动态压缩" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "5" }
    });
    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const lowCompressor = createdCompressors[createdCompressors.length - 1];

    expect(lowCompressor?.threshold.setValueAtTime).toHaveBeenLastCalledWith(-11.4, 0);
    expect(lowCompressor?.ratio.setValueAtTime).toHaveBeenLastCalledWith(1.7000000000000002, 0);

    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "100" }
    });

    expect(lowCompressor?.threshold.setValueAtTime).toHaveBeenLastCalledWith(-38, 0);
    expect(lowCompressor?.ratio.setValueAtTime).toHaveBeenLastCalledWith(15, 0);

    await user.click(screen.getByRole("button", { name: "播放对照音效" }));
    await waitFor(() => expect(document.querySelector(".route-loading")).not.toBeInTheDocument());
    const highCompressor = createdCompressors[createdCompressors.length - 1];

    expect(highCompressor?.threshold.setValueAtTime).toHaveBeenLastCalledWith(-38, 0);
    expect(highCompressor?.ratio.setValueAtTime).toHaveBeenLastCalledWith(15, 0);

    fireEvent.change(screen.getByRole("slider", { name: "效果强度" }), {
      target: { value: "30" }
    });

    expect(highCompressor?.threshold.setValueAtTime).toHaveBeenLastCalledWith(-18.4, 0);
    expect(highCompressor?.ratio.setValueAtTime).toHaveBeenLastCalledWith(5.2, 0);
  });
});
