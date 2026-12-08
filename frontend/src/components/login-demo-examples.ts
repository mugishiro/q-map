import type { Language } from "../i18n";

type Copy = [label: string, question: string, answer: string];
type Route = [Copy, Copy, Copy, Copy];
export type DemoExample = { common: [Copy, Copy, Copy]; routes: [Route, Route, Route] };

// Each branch is a complete conversation about a choice offered in the first answer.
// Keep the authored order: later questions depend on the preceding answer.
export const demoExamples: Record<Language, DemoExample>[] = [
  {
    ja: {
      common: [
        ["卵の料理", "卵で作れる料理は？", "オムレツ、チャーハン、卵スープが作れます。"],
        ["一人分", "一人分を作りたい", "どれも卵1〜2個で、一人分から作れます。"],
        ["簡単な手順", "簡単な手順で教えて", "材料を少なくして、作る順番を短く説明します。"],
      ],
      routes: [
        [
          ["オムレツ", "オムレツの作り方は？", "溶いた卵をフライパンで焼き、半分に折ります。"],
          ["具を入れる", "オムレツに具を入れるなら？", "チーズや炒めた玉ねぎを、折る前に入れます。"],
          ["味つけ", "オムレツの味つけは？", "卵に塩こしょうを加え、焼けたらケチャップを添えます。"],
          ["作る順番", "オムレツを作る順番をまとめて", "具を炒める → 卵を流す → 具をのせて半分に折る、の順です。"],
        ],
        [
          ["チャーハン", "チャーハンの作り方は？", "玉ねぎを炒め、ごはんと溶き卵を加えて混ぜます。"],
          ["ハムを追加", "チャーハンにハムを入れてもいい？", "はい。小さく切って、玉ねぎと一緒に炒めます。"],
          ["しょうゆ味", "チャーハンをしょうゆ味にしたい", "最後にしょうゆを少し加えて、全体を混ぜます。"],
          ["作る順番", "チャーハンを作る順番をまとめて", "具を炒める → ごはんと卵を加える → しょうゆで仕上げる、の順です。"],
        ],
        [
          ["卵スープ", "卵スープの作り方は？", "スープで野菜を煮て、溶き卵を少しずつ流し入れます。"],
          ["豆腐を追加", "卵スープに豆腐も入れたい", "卵を入れる前に、切った豆腐を加えて温めます。"],
          ["ふんわり卵", "スープの卵をふんわりさせるには？", "スープを煮立ててから卵を細く入れ、少し待って混ぜます。"],
          ["作る順番", "卵スープを作る順番をまとめて", "野菜を煮る → 豆腐を温める → 卵を流し入れる、の順です。"],
        ],
      ],
    },
    en: {
      common: [
        ["Egg dishes", "What can I cook with eggs?", "You could make an omelet, fried rice or egg soup."],
        ["One serving", "I'm cooking for one", "Each dish can be made with one or two eggs."],
        ["Simple steps", "Please keep the steps simple", "I'll use a few ingredients and explain the order."],
      ],
      routes: [
        [
          ["Omelet", "How do I make an omelet?", "Cook beaten eggs in a pan, then fold them in half."],
          ["Filling", "What can I put in the omelet?", "Add cheese or cooked onion before folding it."],
          ["Seasoning", "How should I season the omelet?", "Add salt and pepper to the eggs, then serve with ketchup."],
          ["Step order", "Remind me of the omelet steps", "Cook the filling, add the eggs, then fill and fold."],
        ],
        [
          ["Fried rice", "How do I make fried rice?", "Fry chopped onion, then stir in rice and beaten eggs."],
          ["Add ham", "Can I add ham to the fried rice?", "Yes. Chop it and fry it with the onion."],
          ["Soy sauce", "I'd like soy sauce in the fried rice", "Add a little at the end and mix it through."],
          ["Step order", "Remind me of the fried rice steps", "Fry the filling, add rice and eggs, then add soy sauce."],
        ],
        [
          ["Egg soup", "How do I make egg soup?", "Simmer vegetables in broth, then slowly pour in beaten eggs."],
          ["Add tofu", "I'd like tofu in the egg soup too", "Cut it up and warm it in the broth before adding the eggs."],
          ["Soft eggs", "How do I make soft ribbons of egg?", "Pour a thin stream into boiling broth and wait before stirring."],
          ["Step order", "Remind me of the egg soup steps", "Simmer the vegetables, warm the tofu, then pour in the eggs."],
        ],
      ],
    },
  },
  {
    ja: {
      common: [
        ["休日の外出", "休日、子どもとどこへ行こう？", "公園、水族館、図書館なら、親子で過ごせます。"],
        ["半日で外出", "半日で出かけたい", "1か所に絞ると、移動に追われずに過ごせます。"],
        ["荷物少なめ", "荷物は少なくしたい", "飲み物とハンカチを、小さなバッグにまとめましょう。"],
      ],
      routes: [
        [
          ["公園", "公園では何をして遊ぼう？", "ボール遊びや、落ち葉を集める遊びができます。"],
          ["ボールなし", "ボールを持っていかないなら？", "葉っぱの色や形を探す遊びなら、道具はいりません。"],
          ["休む場所", "公園で疲れたらどうしよう？", "ベンチのある場所を、先に休憩場所に決めておきましょう。"],
          ["外出の流れ", "公園での過ごし方をまとめて", "葉っぱを探して歩き、疲れたらベンチで休む流れです。"],
        ],
        [
          ["水族館", "水族館では何を見よう？", "子どもの好きな生き物を、1種類決めて探してみましょう。"],
          ["魚を探す", "魚を見つける遊びにできる？", "好きな色の魚を決めて、水槽の中から探してみましょう。"],
          ["見つけた後", "魚を見つけたら何を話そう？", "色や泳ぎ方を見て、ほかの魚との違いを話してみましょう。"],
          ["外出の流れ", "水族館での過ごし方をまとめて", "魚の色を決める → 水槽で探す → 泳ぎ方を見る、の順です。"],
        ],
        [
          ["図書館", "図書館では何をしよう？", "絵本の棚で、子どもが気になる1冊を選びましょう。"],
          ["本を選ぶ", "子どもが本を選べないときは？", "表紙の絵を見せて、気になる方を選んでもらいましょう。"],
          ["一緒に読む", "選んだ絵本を一緒に楽しむには？", "絵を指さしながら、何が描いてあるか話してみましょう。"],
          ["外出の流れ", "図書館での過ごし方をまとめて", "絵本を選び、絵を見ながら一緒に読む流れです。"],
        ],
      ],
    },
    en: {
      common: [
        ["A day out", "Where can I go with my child?", "Try a park, an aquarium or a library."],
        ["Half a day", "We have half a day", "Choose one place so you don't spend the day traveling."],
        ["Travel light", "I'd like to carry less", "Put drinks and a handkerchief in a small bag."],
      ],
      routes: [
        [
          ["Park", "What can we do at the park?", "Play with a ball or collect interesting leaves."],
          ["No equipment", "What if we don't bring a ball?", "Look for different leaf shapes and colors."],
          ["A rest", "What if we get tired at the park?", "Choose a bench as your rest spot before you start."],
          ["The plan", "Sum up our park visit", "Look for leaves together, then rest on the bench."],
        ],
        [
          ["Aquarium", "What should we see at the aquarium?", "Choose a favorite animal and look for it together."],
          ["Find a fish", "Can we make a fish-finding game?", "Pick a color and look for fish of that color."],
          ["Look closer", "What can we talk about after finding one?", "Compare its colors and swimming with other fish."],
          ["The plan", "Sum up our aquarium visit", "Pick a color, find a fish and watch how it swims."],
        ],
        [
          ["Library", "What can we do at the library?", "Let your child choose a picture book from the shelves."],
          ["Pick a book", "What if they can't choose a book?", "Show two covers and ask which picture they like."],
          ["Read together", "How can we enjoy the book together?", "Point to the pictures and talk about what you see."],
          ["The plan", "Sum up our library visit", "Choose a picture book and look through it together."],
        ],
      ],
    },
  },
  {
    ja: {
      common: [
        ["旅行の英語", "旅行で使う英語を教えて", "お礼、飲み物の注文、道を聞く表現を練習しましょう。"],
        ["短い表現", "短い表現から覚えたい", "どれも1文で使える表現から始められます。"],
        ["意味も確認", "英語と日本語を両方教えて", "英語の例文に、日本語の意味を添えて説明します。"],
      ],
      routes: [
        [
          ["お礼", "英語で「ありがとう」は？", "Thank you. で「ありがとう」です。"],
          ["丁寧なお礼", "もっと丁寧にお礼を言うには？", "Thank you very much. で「本当にありがとうございます」です。"],
          ["手伝いに感謝", "手伝ってくれた人にお礼を言うには？", "Thank you for your help. で「手伝ってくれてありがとう」です。"],
          ["例文を確認", "手伝ってもらったときの例文をもう一度", "Thank you for your help. と伝えます。"],
        ],
        [
          ["飲み物の注文", "英語でコーヒーを注文するには？", "A coffee, please. で「コーヒーをお願いします」です。"],
          ["紅茶に変更", "コーヒーではなく紅茶を頼むには？", "A tea, please. で「紅茶をお願いします」です。"],
          ["2つ注文", "紅茶を2つ頼むには？", "Two teas, please. で「紅茶を2つお願いします」です。"],
          ["例文を確認", "紅茶を2つ頼む例文をもう一度", "Two teas, please. と注文します。"],
        ],
        [
          ["道を聞く", "英語で駅の場所を聞くには？", "Where is the station? で「駅はどこですか」です。"],
          ["トイレの場所", "トイレの場所を聞くには？", "Where is the restroom? で「トイレはどこですか」です。"],
          ["声をかける", "知らない人に丁寧に声をかけたい", "最初に Excuse me. と言ってから、場所を聞きます。"],
          ["例文を確認", "駅への道を丁寧に聞く例文を教えて", "Excuse me. Where is the station? と聞きます。"],
        ],
      ],
    },
    en: {
      common: [
        ["Travel English", "Help me learn English for travel", "Let's practice thanks, ordering a drink and asking directions."],
        ["Short phrases", "I'd like short phrases first", "We can start with one sentence for each situation."],
        ["Explain it", "Please explain what each phrase means", "I'll give a phrase and explain when to use it."],
      ],
      routes: [
        [
          ["Saying thanks", "How do I say thank you?", "Say: Thank you."],
          ["More thanks", "How can I make it more polite?", "Say: Thank you very much."],
          ["For help", "How do I thank someone for helping?", "Say: Thank you for your help."],
          ["The phrase", "Remind me how to thank someone for helping", "Use: Thank you for your help."],
        ],
        [
          ["Order a drink", "How do I order a coffee?", "Say: A coffee, please."],
          ["Order tea", "How do I order tea instead?", "Say: A tea, please."],
          ["Order two", "How do I order two teas?", "Say: Two teas, please."],
          ["The phrase", "Remind me how to order two teas", "Use: Two teas, please."],
        ],
        [
          ["Directions", "How do I ask where the station is?", "Say: Where is the station?"],
          ["Restroom", "How do I ask where the restroom is?", "Say: Where is the restroom?"],
          ["Be polite", "How do I start the question politely?", "Start with Excuse me, then ask your question."],
          ["The phrase", "Give me a polite way to ask for the station", "Say: Excuse me. Where is the station?"],
        ],
      ],
    },
  },
  {
    ja: {
      common: [
        ["部屋の片付け", "部屋を片付けたい。どこから始める？", "机、本棚、洋服を、場所ごとに分けて片付けましょう。"],
        ["少しずつ", "一度に全部は片付けられない", "まず1か所だけ選び、ほかの場所はあとに回しましょう。"],
        ["15分だけ", "15分くらいで進めたい", "選んだ場所の、よく使うものから片付けましょう。"],
      ],
      routes: [
        [
          ["机", "机の上から片付けるには？", "ごみを捨てて、ペンとノートを使う場所に戻します。"],
          ["ペンの置き場", "机のペンをどこに置こう？", "よく使う2〜3本だけ、手元のペン立てに入れましょう。"],
          ["紙の整理", "机にたまった紙はどうする？", "残す紙と捨てる紙に分け、残すものは1つのファイルに入れます。"],
          ["片付けの順", "机を片付ける順番をまとめて", "ごみを捨てる → ペンを戻す → 紙をファイルに入れる、の順です。"],
        ],
        [
          ["本棚", "本棚から片付けるには？", "読みかけ、読む予定、読み終えた本に分けましょう。"],
          ["読みかけの本", "読みかけの本はどこに置く？", "取り出しやすい棚の手前に、まとめて立てましょう。"],
          ["戻す場所", "読み終えた本の場所は？", "棚の奥や上段など、手前以外の場所にまとめます。"],
          ["片付けの順", "本棚を片付ける順番をまとめて", "読む状況で分ける → 読みかけを手前に置く → 残りを戻す、の順です。"],
        ],
        [
          ["洋服", "洋服から片付けるには？", "今着る服、季節外の服、手放す服に分けましょう。"],
          ["よく着る服", "よく着る服はどこに置く？", "手の届きやすい引き出しや、ハンガーの手前に置きましょう。"],
          ["季節外の服", "季節外の服はどうしまう？", "洗って乾かしてから、箱や引き出しの奥にまとめます。"],
          ["片付けの順", "洋服を片付ける順番をまとめて", "服を3つに分ける → 今着る服を手前へ → 季節外の服を奥へ、の順です。"],
        ],
      ],
    },
    en: {
      common: [
        ["Tidy a room", "Where should I start tidying my room?", "Work on one area: your desk, bookshelves or clothes."],
        ["One area", "I can't do the whole room at once", "Pick one area and leave the others for later."],
        ["15 minutes", "I have about fifteen minutes", "Start with the things you use most in that area."],
      ],
      routes: [
        [
          ["Desk", "How do I start with my desk?", "Throw out rubbish, then put away pens and notebooks."],
          ["Pens", "Where should I keep my desk pens?", "Keep two or three favorites in a holder within reach."],
          ["Papers", "What about the papers on my desk?", "Sort them into keep and discard, then file what you keep."],
          ["Step order", "Sum up the desk steps", "Remove rubbish, put away pens, then file the papers."],
        ],
        [
          ["Bookshelves", "How do I start with my bookshelves?", "Sort books into reading now, reading later and finished."],
          ["Current books", "Where do my current books go?", "Stand them together at the front of an easy-to-reach shelf."],
          ["Finished books", "Where should finished books go?", "Group them toward the back or on a higher shelf."],
          ["Step order", "Sum up the bookshelf steps", "Sort by reading status, put current books in front and return the rest."],
        ],
        [
          ["Clothes", "How do I start with my clothes?", "Sort them into wearing now, out of season and giving away."],
          ["Everyday wear", "Where do everyday clothes go?", "Use easy-to-reach drawers or the front of the hanging rail."],
          ["Out of season", "How do I store out-of-season clothes?", "Wash and dry them, then store them farther back."],
          ["Step order", "Sum up the clothes steps", "Sort into three groups, keep current clothes near and store the rest."],
        ],
      ],
    },
  },
  {
    ja: {
      common: [
        ["お弁当", "お弁当の主食は何にしよう？", "おにぎり、サンドイッチ、焼きそばから選べます。"],
        ["一人分", "一人分のお弁当にしたい", "小さなお弁当箱に入る量で考えましょう。"],
        ["手軽に作る", "材料を少なくして作りたい", "具を1〜2種類に絞ると、準備しやすくなります。"],
      ],
      routes: [
        [
          ["おにぎり", "おにぎりの具は何がいい？", "梅干しや、焼いた鮭など、1種類から選んでみましょう。"],
          ["鮭おにぎり", "鮭のおにぎりを作るには？", "焼いた鮭の骨を取り、ほぐしてごはんに混ぜます。"],
          ["形を作る", "おにぎりを簡単に握るには？", "ラップにごはんをのせ、包んで三角形に整えます。"],
          ["作る順番", "鮭おにぎりを作る順番をまとめて", "鮭をほぐす → ごはんに混ぜる → ラップで形を整える、の順です。"],
        ],
        [
          ["サンドイッチ", "サンドイッチの具は何がいい？", "ハムとチーズなら、挟むだけで作れます。"],
          ["具を重ねる", "ハムとチーズをどう重ねる？", "パンにハム、チーズの順でのせ、もう1枚のパンで挟みます。"],
          ["切り方", "サンドイッチを食べやすく切るには？", "軽く押さえてから、半分か4つに切り分けます。"],
          ["作る順番", "サンドイッチを作る順番をまとめて", "パンに具をのせる → もう1枚で挟む → 食べやすく切る、の順です。"],
        ],
        [
          ["焼きそば", "焼きそばには何を入れよう？", "キャベツとにんじんなら、切って麺と一緒に炒められます。"],
          ["野菜を切る", "焼きそばの野菜はどう切る？", "キャベツは一口大、にんじんは細切りにします。"],
          ["炒める順", "焼きそばは何から炒める？", "にんじん、キャベツ、麺の順で炒め、ソースを加えます。"],
          ["作る順番", "焼きそばを作る順番をまとめて", "野菜を切る → 野菜と麺を炒める → ソースで味つけする、の順です。"],
        ],
      ],
    },
    en: {
      common: [
        ["Packed lunch", "What can I pack for lunch?", "Try rice balls, a sandwich or stir-fried noodles."],
        ["One lunch", "It's just for me", "Let's make enough for a small lunchbox."],
        ["Fewer items", "I'd like fewer ingredients", "Choose one or two fillings to keep preparation simple."],
      ],
      routes: [
        [
          ["Rice balls", "What can I put in rice balls?", "Pick a filling such as pickled plum or cooked salmon."],
          ["Salmon", "How do I make salmon rice balls?", "Remove the bones from cooked salmon, flake it and mix with rice."],
          ["Shaping", "How can I shape rice balls easily?", "Wrap rice in food wrap and gently shape it into a triangle."],
          ["Step order", "Sum up the salmon rice ball steps", "Flake the salmon, mix it into rice and shape with food wrap."],
        ],
        [
          ["Sandwich", "What can I put in a sandwich?", "Ham and cheese make a simple filling."],
          ["Layering", "How do I layer the ham and cheese?", "Put ham and cheese on bread, then add the second slice."],
          ["Cutting", "How should I cut the sandwich?", "Hold it gently and cut it into halves or quarters."],
          ["Step order", "Sum up the sandwich steps", "Layer the filling on bread, add the second slice and cut."],
        ],
        [
          ["Noodles", "What goes in stir-fried noodles?", "Cabbage and carrot are easy to chop and fry with noodles."],
          ["Chopping", "How should I cut the vegetables?", "Cut cabbage into small pieces and carrot into thin strips."],
          ["Frying order", "What should I fry first?", "Fry carrot, cabbage and noodles in that order, then add sauce."],
          ["Step order", "Sum up the noodle steps", "Chop the vegetables, fry them with noodles and add sauce."],
        ],
      ],
    },
  },
  {
    ja: {
      common: [
        ["贈りもの", "友だちへの贈りもの、何がいい？", "本、お菓子、マグカップなら、好みに合わせて選べます。"],
        ["小さな品", "持ち帰りやすいものにしたい", "本1冊、小箱のお菓子、カップ1つなら、大きな荷物になりません。"],
        ["普段使い", "普段から楽しめるものがいい", "読む、食べる、飲み物を入れる、のどれが好きかで選びましょう。"],
      ],
      routes: [
        [
          ["本", "本を贈るなら、どう選ぶ？", "友だちの好きな分野で、まだ持っていない本を探しましょう。"],
          ["料理の本", "料理が好きな友だちには？", "写真が多く、普段の料理に使えるレシピ本が選べます。"],
          ["選ぶ基準", "レシピ本を選ぶときに見るところは？", "作りたい料理があるか、材料が手に入りやすいかを見ます。"],
          ["選び方", "料理の本の選び方をまとめて", "好きな料理の分野で、写真と身近な材料の多い本を選びます。"],
        ],
        [
          ["お菓子", "お菓子を贈るなら、どう選ぶ？", "好きな味を聞いて、小分けのお菓子を選びましょう。"],
          ["甘さ控えめ", "甘すぎないお菓子が好きみたい", "甘さ控えめのクッキーや、塩味のおせんべいを探しましょう。"],
          ["個包装", "少しずつ食べられるものにしたい", "1つずつ包まれた、小さな箱入りのお菓子が向いています。"],
          ["選び方", "お菓子の選び方をまとめて", "好きな味で、個包装になった小箱のお菓子を選びます。"],
        ],
        [
          ["マグカップ", "マグカップを贈るなら、どう選ぶ？", "好きな色と、普段飲む飲み物に合う大きさで選びましょう。"],
          ["コーヒー用", "コーヒーをよく飲んでいる", "片手で持ちやすい、小ぶりなマグカップを探しましょう。"],
          ["持ちやすさ", "持ちやすさはどう確かめる？", "持ち手に指が入り、空の状態で重すぎないかを確かめます。"],
          ["選び方", "マグカップの選び方をまとめて", "好きな色で、小ぶりで持ちやすいカップを選びます。"],
        ],
      ],
    },
    en: {
      common: [
        ["A gift", "What can I give a friend?", "Consider a book, some treats or a mug."],
        ["Easy to carry", "I'd like something easy to carry", "One book, a small box of treats or a single mug would fit."],
        ["Everyday use", "Something they can enjoy every day", "Choose based on whether they enjoy reading, snacks or a drink."],
      ],
      routes: [
        [
          ["Book", "How should I choose a book as a gift?", "Look in a subject they like for a book they don't already own."],
          ["Cookbook", "My friend likes cooking", "Try a cookbook with clear photos and everyday recipes."],
          ["What to check", "What should I look for in a cookbook?", "Check for dishes they'd make and easy-to-find ingredients."],
          ["The choice", "Sum up how to choose the cookbook", "Pick their kind of food, with photos and familiar ingredients."],
        ],
        [
          ["Treats", "How should I choose treats as a gift?", "Ask what flavors they like and choose small wrapped portions."],
          ["Less sweet", "They don't like very sweet snacks", "Look for lightly sweet cookies or savory rice crackers."],
          ["Small portions", "They'd like to eat a little at a time", "Choose a small box with individually wrapped pieces."],
          ["The choice", "Sum up how to choose the treats", "Pick a flavor they like in a small box of wrapped portions."],
        ],
        [
          ["Mug", "How should I choose a mug as a gift?", "Choose a color they like and a size that fits their usual drink."],
          ["For coffee", "They often drink coffee", "Look for a smaller mug that's easy to hold in one hand."],
          ["Easy to hold", "How do I check if a mug is easy to hold?", "Check that the handle fits their fingers and the mug isn't too heavy."],
          ["The choice", "Sum up how to choose the mug", "Pick their favorite color in a small, easy-to-hold mug."],
        ],
      ],
    },
  },
];
