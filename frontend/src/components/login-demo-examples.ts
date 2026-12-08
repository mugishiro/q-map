import type { Language } from "../i18n";
type Copy = [label: string, question: string, answer: string];
type Example = { common: Copy[]; routes: Copy[][] };

export const extraExamples: Record<Language, Example>[] = [
  {
    ja: { common: [["夕ごはん", "今夜、何を作ろう？", "冷蔵庫にあるものから考えてみましょう。"], ["卵と野菜", "卵と野菜がある", "炒めもの、ごはんもの、スープが作れそうです。"], ["手軽に", "あまり時間をかけたくない", "使う道具を少なくして考えましょう。"]], routes: [
      [["炒めもの", "手早く炒めものにしたい", "野菜を先に炒めて、最後に卵を加えましょう。"], ["味つけ", "さっぱりした味にしたい", "塩を少しと、仕上げにレモンを。"], ["もう一品", "付け合わせもほしい", "冷ややっこなら、火を使わずに添えられます。"]],
      [["ごはん", "ごはんと合わせるなら？", "卵と野菜のチャーハンはどうでしょう。"], ["下ごしらえ", "先に何を準備する？", "野菜を小さく切って、卵を溶いておきます。"], ["少なめに", "一人分だけ作りたい", "小さめのフライパンで作れます。"]],
      [["スープ", "温かいスープにしたい", "野菜を煮て、溶き卵を細く流し入れましょう。"], ["具を追加", "豆腐も入れていい？", "卵の前に加えると、崩さず温められます。"], ["合わせる", "何と一緒に食べよう？", "おにぎりを添えると、軽い夕食になります。"]],
    ] },
    en: { common: [["Dinner", "What should I cook tonight?", "Let's start with what's in the fridge."], ["Eggs & veg", "I have eggs and vegetables", "You could make a stir-fry, rice or soup."], ["Keep it easy", "I do not have much time", "Let us keep the equipment and steps simple."]], routes: [
      [["Stir-fry", "Something quick in a pan", "Cook the vegetables first, then add the eggs."], ["Seasoning", "I'd like a fresh flavor", "Try a little salt and a squeeze of lemon."], ["On the side", "What can I serve with it?", "Cold tofu would make a simple side."]],
      [["Rice", "What about a rice dish?", "Try egg and vegetable fried rice."], ["Prep", "What should I prepare first?", "Chop the vegetables and beat the eggs."], ["One portion", "Just enough for one person", "A small frying pan should do."]],
      [["Soup", "I'd like a warm soup", "Simmer the vegetables, then slowly pour in beaten eggs."], ["More filling", "Can I add tofu?", "Add it before the eggs to warm it gently."], ["A meal", "What goes with the soup?", "A rice ball could turn it into a light dinner."]],
    ] },
  },
  {
    ja: { common: [["英語の練習", "英語の勉強を続けたい", "毎日の中で、短くできる練習から考えましょう。"], ["一日十分", "一日十分ならできそう", "読む、聞く、話すのどれから始めますか？"], ["少しずつ", "長い時間は取れない", "一度に一つだけ、短く練習しましょう。"]], routes: [
      [["読む", "短い文章を読みたい", "興味のある話題を一段落だけ読んでみましょう。"], ["単語", "知らない単語が多い", "まず一文の意味を考えてから調べてみては。"], ["振り返る", "読んだ内容を残したい", "分かったことを一行だけ書いておきましょう。"]],
      [["聞く", "通勤中に聞く練習をしたい", "短い音声を一本選んで、繰り返し聞きましょう。"], ["字幕", "字幕は見てもいい？", "最初は見て、二回目は音だけで聞いてみましょう。"], ["聞き直す", "聞き取れないところがある", "その一文だけ、区切って聞いてみましょう。"]],
      [["話す", "声に出す練習をしたい", "今日したことを、一文で言ってみましょう。"], ["言い換え", "言いたい単語が出ない", "知っている短い言葉で説明してみては。"], ["続ける", "明日も同じ練習でいい？", "同じ形で、話題だけ変えてみましょう。"]],
    ] },
    en: { common: [["English", "I'd like to keep practicing English", "Let's find a small practice that fits your day."], ["Ten minutes", "I can spend ten minutes a day", "Would you like to read, listen or speak?"], ["Small steps", "I cannot set aside a long session", "Practice one small thing at a time."]], routes: [
      [["Reading", "I'd like to read short texts", "Start with one paragraph on a topic you enjoy."], ["New words", "There are lots of unfamiliar words", "Try to understand the sentence before looking them up."], ["Looking back", "How can I keep track?", "Write one line about what you understood."]],
      [["Listening", "I'd like to listen on my commute", "Pick one short recording to listen to again."], ["Subtitles", "Can I use subtitles?", "Use them first, then listen once without them."], ["Replay", "I can't catch one part", "Replay that sentence in smaller pieces."]],
      [["Speaking", "I'd like to practice speaking", "Say one sentence about something you did today."], ["Rephrasing", "I can't find the right word", "Explain it using a few words you know."], ["Tomorrow", "Should I do this again tomorrow?", "Keep the same exercise and change the topic."]],
    ] },
  },
  {
    ja: { common: [["机の整理", "机の上を使いやすくしたい", "よく使うものから置き場所を決めましょう。"], ["置き場所", "本と文具が散らかっている", "本、文具、作業する場所に分けて考えましょう。"], ["手元から", "まず手元を片付けたい", "いつも使うものから置き場所を決めましょう。"]], routes: [
      [["本", "読みかけの本を近くに置きたい", "机の端に、今読む一冊だけ置いてみては。"], ["立てて置く", "積み重ねると探しにくい", "薄い仕切りで立てると、背表紙が見えます。"], ["読み終えたら", "読み終わった本は？", "棚へ戻す場所を一か所決めておきましょう。"]],
      [["文具", "ペンがすぐ見つからない", "よく使う二、三本を手前にまとめましょう。"], ["引き出し", "細かいものも片付けたい", "浅い箱で引き出しの中を区切ってみては。"], ["戻す場所", "また散らかりそう", "使ったあと、同じ箱へ戻すことから始めましょう。"]],
      [["作業場所", "書く場所を広くしたい", "手前にノート一冊分の空間を空けましょう。"], ["配線", "コードが邪魔になる", "机の奥へまとめると、手元が空きます。"], ["毎日の片付け", "きれいな状態を保ちたい", "一日の終わりに、ノートを閉じて片付けましょう。"]],
    ] },
    en: { common: [["A clear desk", "I'd like a more useful desk", "Let's start with the things you use often."], ["Finding space", "Books and stationery are everywhere", "Think about books, stationery and your work area."], ["Within reach", "I want to start with the space in front of me", "Start by finding homes for the things you use often."]], routes: [
      [["Books", "I want my current book nearby", "Keep just that one book at the side of your desk."], ["Upright", "Stacks are hard to search", "Try standing books between small dividers."], ["Finished", "Where do finished books go?", "Choose one place on a shelf to return them to."]],
      [["Pens", "I can never find a pen", "Keep two or three favorites within reach."], ["Drawers", "What about the small things?", "Use shallow boxes as drawer dividers."], ["Putting back", "It'll get messy again", "Start by returning each item to the same box."]],
      [["Work area", "I need more space to write", "Leave room for an open notebook in front of you."], ["Cables", "The cables get in the way", "Gather them toward the back of the desk."], ["Daily reset", "How do I keep it clear?", "Close and put away your notebook at the end of the day."]],
    ] },
  },
  {
    ja: { common: [["次の一冊", "次に読む本を考えたい", "今、どんな時間を過ごしたいですか？"], ["気分で選ぶ", "気軽に読めるものがいい", "物語、エッセイ、短い作品から選べそうです。"], ["少しずつ", "少しずつ読み進めたい", "区切りをつけやすい作品を考えましょう。"]], routes: [
      [["物語", "知らない世界を読んでみたい", "旅や街を舞台にした物語はどうでしょう。"], ["登場人物", "人物の会話を楽しみたい", "登場人物の少ない作品から探してみては。"], ["試し読み", "選びきれないときは？", "最初の数ページを読んで、続きが気になる方を。"]],
      [["エッセイ", "人の日常を読んでみたい", "食べ物や暮らしのエッセイが合いそうです。"], ["寝る前", "寝る前に少し読みたい", "一編が短いものなら、区切りをつけやすいです。"], ["気になる一文", "好きな文章を残したい", "ページに付箋を一枚貼っておきましょう。"]],
      [["短い作品", "通勤中に読みたい", "短編なら、移動の合間にも読めます。"], ["少しずつ", "途中で止めても楽しめる？", "一話ずつ独立した作品を選んでみては。"], ["持ち歩く", "荷物を増やしたくない", "文庫か電子書籍なら持ち歩きやすそうです。"]],
    ] },
    en: { common: [["Next book", "What should I read next?", "What sort of reading time would you enjoy?"], ["Your mood", "Something easy to pick up", "Try a story, essays or a short collection."], ["A little a day", "I would like to read a little at a time", "Look for something with natural places to pause."]], routes: [
      [["A story", "I'd like to visit another world", "Look for a story set in a city or on a journey."], ["Characters", "I enjoy good dialogue", "Try a story with a small cast of characters."], ["First pages", "How do I choose between two?", "Read a few pages and see which makes you curious."]],
      [["Essays", "I'd like to read about everyday life", "Essays about food or home might suit you."], ["Before bed", "Just a little reading before bed", "Short individual pieces are easy to pause between."], ["A sentence", "I'd like to remember a favorite line", "Mark the page with a small sticky note."]],
      [["Short works", "I'd like to read on my commute", "Short stories can fit between stops."], ["In pieces", "Can I pause in the middle?", "Choose a collection of independent stories."], ["Travel light", "I don't want another heavy book", "Try a paperback or an ebook."]],
    ] },
  },
  {
    ja: { common: [["小さな旅", "日帰りで出かけたい", "移動も楽しめる、近場の旅を考えましょう。"], ["行き方", "車を使わずに行きたい", "電車、バス、徒歩で行ける場所がよさそうです。"], ["半日で", "半日くらいで戻りたい", "帰り道も含めて、近い場所から選びましょう。"]], routes: [
      [["電車", "電車に乗って景色を見たい", "途中の駅で降りて、街を歩いてみては。"], ["途中下車", "駅に着いたら何をしよう？", "まず駅前の道を一本、歩いてみましょう。"], ["帰りの時間", "帰る時間は決めておく？", "帰りの便を一つ調べておくと、のんびり歩けます。"]],
      [["バス", "バスで行ける場所は？", "街の外れの公園や、小さな港もよさそうです。"], ["待ち時間", "待ち時間も楽しみたい", "近くの店で飲み物を買って、ひと休みしましょう。"], ["持ち物", "身軽に出かけたい", "飲み物と小さなバッグにまとめてみては。"]],
      [["歩く", "近所を旅する気分で歩きたい", "いつも曲がらない角を、一つ曲がってみましょう。"], ["寄り道", "途中で何を探そう？", "気になる看板や、小さな店を見つけてみては。"], ["記録", "歩いた場所を覚えておきたい", "帰ってから、気になった場所を一つメモしましょう。"]],
    ] },
    en: { common: [["A day out", "I'd like to take a small day trip", "Let's find somewhere nearby and enjoy the journey."], ["Getting there", "I'd rather not drive", "Consider somewhere reachable by train, bus or on foot."], ["Half a day", "I would like to be back in half a day", "Choose somewhere close enough for the return journey too."]], routes: [
      [["By train", "I'd like to enjoy the view by train", "Get off at a station and explore the town."], ["A stop", "What should I do when I arrive?", "Start with one street outside the station."], ["Coming home", "Should I plan my return?", "Look up one return service so you can wander at ease."]],
      [["By bus", "Where could I go by bus?", "Try a park on the edge of town or a small harbor."], ["Waiting", "How can I enjoy the wait?", "Pick up a drink nearby and take a break."], ["Packing", "I'd like to travel light", "Keep your drink and a few essentials in a small bag."]],
      [["On foot", "I'd like to explore my own neighborhood", "Take one turn you usually walk past."], ["A detour", "What should I look for?", "Notice an interesting sign or a small shop."], ["Remembering", "I'd like to remember where I went", "Write down one place that caught your attention."]],
    ] },
  },
];

export function extraExampleCopy(index: number, language: Language) {
  const example = extraExamples[index][language];
  return { common: example.common, routes: example.routes.map((route) => {
    const end: Copy = language === "ja" ? ["まとめ", "ここまでの話をまとめたい", "選んだ道の話だけ、手元に残しておきましょう。"] : ["A note", "I'd like to keep a short note", "Keep a note of the choices along this branch."];
    const steps = [...route, end];
    return steps.map((step, depth) => depth === 0 ? [step] : steps.slice(depth));
  }) };
}
