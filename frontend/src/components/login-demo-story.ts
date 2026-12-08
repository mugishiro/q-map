import type { Language } from "../i18n";
import type { DemoNode } from "./login-demo-graph";
import { extraExamples, extraExampleCopy } from "./login-demo-examples";
export const DEMO_EXAMPLE_COUNT = extraExamples.length + 1;

type Exchange = { label: string; question: string; answer: string };
type Copy = [label: string, question: string, answer: string];

const copy: Record<Language, { common: Copy[]; routes: Copy[][][] }> = {
  ja: {
    common: [
      ["週末の予定", "週末、どこに行こう？", "天気に合わせて、近場で過ごすのはどう？"],
      ["近場で半日", "半日で行ける場所がいい", "散歩や美術館なら、半日でも楽しめます。"],
      ["駅の近く", "駅から近いところがいい", "歩いて回れる範囲で考えてみましょう。"],
    ],
    routes: [
      [
        [["晴れの日", "晴れたら、外を歩きたい", "川沿いを散歩して、公園でひと休み。"]],
        [["カフェ", "途中でカフェに寄りたい", "公園の近くなら、散歩の途中に寄れます。"], ["静かな道", "人の少ない道はある？", "川の支流沿いなら、静かに歩けそうです。"], ["短いコース", "短めのコースにできる？", "駅から公園までの往復にしましょう。"]],
        [["ひと休み", "ゆっくり休める場所は？", "木陰のベンチで、お茶を飲むのもよさそう。"], ["寄り道", "もう一か所、寄るなら？", "帰り道の小さな書店に寄ってみては。"]],
        [["帰り道", "帰りはどうしよう？", "夕方になる前に、駅へ戻る道を選びましょう。"], ["持ち物", "何を持っていこう？", "水筒と、歩きやすい靴があると安心です。"]],
      ],
      [
        [["雨の日", "雨だったら、どうしよう？", "美術館と喫茶店なら、雨でも楽しめます。"]],
        [["美術館", "美術館でゆっくりしたい", "展示を見たあと、館内のカフェでひと休み。"], ["喫茶店", "喫茶店を中心に回りたい", "駅の近くで、本を読めるお店を探しましょう。"], ["屋内の散歩", "屋内でも少し歩きたい", "屋根のある商店街を歩くのもよさそう。"]],
        [["混む時間", "混む時間を避けたい", "お昼より少し早めに出かけてみましょう。"], ["本を一冊", "待ち時間には何をしよう？", "読みかけの本を一冊持っていくのはどう？"]],
        [["帰り道", "帰りは濡れずに帰れる？", "駅まで屋根のある道を選びましょう。"], ["持ち物", "何を持っていこう？", "小さな傘と、本が一冊あるとよさそう。"]],
      ],
      [
        [["夕方から", "夕方から出かけるなら？", "駅近くの書店と、喫茶店はいかがでしょう。"]],
        [["書店", "本を見て回りたい", "書店で気になる一冊を探してみましょう。"], ["喫茶店", "静かな店で過ごしたい", "大通りから少し離れた喫茶店を探しましょう。"], ["短い散歩", "少しだけ散歩もしたい", "駅の近くの公園なら、帰りに立ち寄れます。"]],
        [["ひと休み", "ゆっくり休む時間もほしい", "予定を詰めず、ひとつのお店で過ごしましょう。"], ["寄り道", "ほかにも立ち寄るなら？", "近くのパン屋で、明日の朝ごはんを選んでみては。"]],
        [["帰る時間", "何時ごろ帰ろう？", "夕食の前に戻れるくらいが、ゆっくり過ごせそう。"], ["持ち物", "何を持っていこう？", "小さなバッグと、本が一冊あれば十分です。"]],
      ],
    ],
  },
  en: {
    common: [["Weekend", "Where should I go this weekend?", "How about somewhere nearby, depending on the weather?"], ["Half a day", "I have half a day", "A walk or a museum could fit nicely."], ["Near a station", "Somewhere near the station", "Let's keep everything within walking distance."]],
    routes: [
      [
        [["Sunny day", "What if it's sunny?", "Walk by the river and take a break in the park."]],
        [["Café", "I'd like to stop at a café", "Look for one near the park."], ["Quiet walk", "Is there a quieter path?", "Try a path along a smaller stream."], ["Short walk", "Can we make it shorter?", "Walk from the station to the park and back."]],
        [["A break", "Where can I take a break?", "A shady bench could be a nice spot."], ["A detour", "One more stop?", "Try the small bookshop on the way back."]],
        [["Going home", "How should I get home?", "Head back to the station before evening."], ["Packing", "What should I bring?", "Water and comfortable shoes."]],
      ],
      [
        [["Rainy day", "What if it rains?", "A museum and a café would work on a rainy day."]],
        [["Museum", "I'd like to visit a museum", "See the exhibition, then take a café break."], ["Café", "I'd rather spend time in a café", "Find a quiet place to read near the station."], ["Indoor walk", "Can I still go for a walk?", "Try a covered shopping street."]],
        [["Quiet hours", "I'd like to avoid crowds", "Head out a little before lunchtime."], ["A book", "What can I do while waiting?", "Bring the book you've been reading."]],
        [["Going home", "Can I stay dry on the way home?", "Choose a covered path to the station."], ["Packing", "What should I bring?", "A small umbrella and a book."]],
      ],
      [
        [["Evening", "What about an evening out?", "Try a bookshop and a café near the station."]],
        [["Bookshop", "I'd like to browse some books", "Look for an interesting read in a local shop."], ["Café", "I'd like somewhere quiet", "Try a café away from the main street."], ["Short walk", "Could I take a short walk too?", "Stop at the park near the station."]],
        [["A break", "I'd like some time to relax", "Stay a while in one place, without a packed schedule."], ["A detour", "One more stop?", "Pick up breakfast for tomorrow at a bakery."]],
        [["Going home", "When should I head home?", "Leave enough time for a relaxed dinner."], ["Packing", "What should I bring?", "A small bag and a book should be enough."]],
      ],
    ],
  },
};

export const DEMO_MOTION = { moveDuration: 180, growDuration: 850 };
export const STORY_TIMING = { intro: 1000, select: 650, type: 650, grow: DEMO_MOTION.moveDuration + DEMO_MOTION.growDuration + 80, answer: 280, read: 1450 };
export type StoryPhase = { kind: "select" | "type" | "grow" | "answer" | "read"; start: number; end: number; from: number; node: number; created: number };
export type DemoStory = { graph: DemoNode[]; exchanges: Exchange[]; phases: StoryPhase[]; duration: number };

export function conversationPath(graph: DemoNode[], index: number): number[] {
  const path: number[] = [];
  for (let current = index; current >= 0; current = graph[current].parent) path.unshift(current);
  return path;
}

export function createDemoStory(graph: DemoNode[], language: Language = "ja", example = 0): DemoStory {
  const children = graph.map((_, parent) => graph.flatMap((node, index) => node.parent === parent ? [index] : []));
  const fork = children.findIndex((items) => items.length > 1);
  const routes: Array<{ route: number; depth: number } | undefined> = [];
  const text = example === 0 ? copy[language] : extraExampleCopy((example - 1) % extraExamples.length, language);
  const questions: string[] = [];
  const exchanges = graph.map((node, index) => {
    const sibling = node.parent < 0 ? 0 : children[node.parent].indexOf(index);
    const inherited = routes[node.parent];
    const route = node.parent === fork ? { route: sibling % 3, depth: 0 }
      : inherited ? { route: inherited.route, depth: inherited.depth + 1 } : undefined;
    routes[index] = route;
    const options = route ? text.routes[route.route][Math.min(route.depth, text.routes[route.route].length - 1)] : [text.common[Math.min(conversationPath(graph, index).length - 1, text.common.length - 1)]];
    const unused = options.filter((option) => option[1] !== questions[node.parent]);
    const choices = unused.length ? unused : options;
    const [label, question, answer] = choices[sibling % choices.length];
    questions[index] = question;
    return { label, question, answer };
  });

  const phases: StoryPhase[] = [];
  let time = 0;
  let active = 0;
  const add = (kind: StoryPhase["kind"], duration: number, node: number, created: number) => {
    phases.push({ kind, start: time, end: time + duration, from: active, node, created });
    time += duration;
  };
  add("read", STORY_TIMING.intro, 0, 0);
  for (let node = 1; node < graph.length; node++) {
    const parent = graph[node].parent;
    if (active !== parent) {
      add("select", STORY_TIMING.select, parent, node - 1);
      active = parent;
    }
    add("type", STORY_TIMING.type, node, node - 1);
    add("grow", STORY_TIMING.grow, node, node);
    active = node;
    add("answer", STORY_TIMING.answer, node, node);
    add("read", STORY_TIMING.read, node, node);
  }
  return { graph, exchanges, phases, duration: time };
}

export function storyFrame(story: DemoStory, elapsed: number) {
  const phase = story.phases.find((item) => elapsed < item.end) ?? story.phases[story.phases.length - 1];
  const progress = Math.max(0, Math.min(1, (elapsed - phase.start) / (phase.end - phase.start)));
  const selected = phase.kind === "type" ? story.graph[phase.node].parent
    : phase.kind === "select" && progress < 0.65 ? phase.from : phase.node;
  return { phase, progress, selected, path: conversationPath(story.graph, selected) };
}
