// Content library: verified verses (和合本, public domain), reading plans,
// prayer templates, Bible books, milestones and the trilingual UI dictionary.

export type Lang = "hant" | "hans" | "en";

export const VERSES: { text: string; ref: string; reflect: string }[] = [
  { text: "耶和華是我的牧者，我必不至缺乏。", ref: "詩篇 23:1", reflect: "今日邊一件事，可以交託俾牧者帶領？" },
  { text: "你要專心仰賴耶和華，不可倚靠自己的聰明，", ref: "箴言 3:5", reflect: "邊個決定需要先求問神，唔好靠自己？" },
  { text: "你不要害怕，因為我與你同在；不要驚惶，因為我是你的神。我必堅固你，我必幫助你；我必用我公義的右手扶持你。", ref: "以賽亞書 41:10", reflect: "今日最驚嘅事係乜？神點樣與你同在？" },
  { text: "我靠着那加給我力量的，凡事都能作。", ref: "腓立比書 4:13", reflect: "邊件難事需要靠主嘅力量行第一步？" },
  { text: "神是我們的避難所，是我們的力量，是我們在患難中隨時的幫助。", ref: "詩篇 46:1", reflect: "今日去邊度「避難」安靜一陣？" },
  { text: "我們不至消滅，是出於耶和華諸般的慈愛；是因他的憐憫不至斷絕。每早晨，這都是新的；你的誠實極其廣大！", ref: "耶利米哀歌 3:22-23", reflect: "今朝有咩新嘅恩典值得數算？" },
  { text: "我豈沒有吩咐你嗎？你當剛強壯膽！不要懼怕，也不要驚惶；因為你無論往哪裏去，耶和華你的神必與你同在。", ref: "約書亞記 1:9", reflect: "今日要去邊度？記住邊個與你同去？" },
  { text: "這是耶和華所定的日子，我們在其中要高興歡喜！", ref: "詩篇 118:24", reflect: "今日有咩值得高興歡喜嘅小事？" },
  { text: "凡勞苦擔重擔的人可以到我這裏來，我就使你們得安息。", ref: "馬太福音 11:28", reflect: "你而家擔住咩重擔？點樣交俾耶穌？" },
  { text: "我是葡萄樹，你們是枝子。常在我裏面的，我也常在他裏面，這人就多結果子；因為離了我，你們就不能作甚麼。", ref: "約翰福音 15:5", reflect: "今日點樣「常在」主裏面多一陣？" },
  { text: "但願使人有盼望的神，因信將諸般的喜樂、平安充滿你們的心，使你們藉着聖靈的能力大有盼望！", ref: "羅馬書 15:13", reflect: "你今日嘅盼望放喺邊度？" },
  { text: "耶和華我的磐石，我的救贖主啊，願我口中的言語、心裏的意念在你面前蒙悅納。", ref: "詩篇 19:14", reflect: "今日講說話之前，先諗邊一句？" },
  { text: "要常常喜樂，不住地禱告，凡事謝恩；因為這是神在基督耶穌裏向你們所定的旨意。", ref: "帖撒羅尼迦前書 5:16-18", reflect: "今日邊件事可以謝恩？" },
  { text: "當將你的事交託耶和華，並倚靠他，他就必成全。", ref: "詩篇 37:5", reflect: "邊件事要交託，唔再自己死撐？" },
  { text: "但那等候耶和華的必從新得力。他們必如鷹展翅上騰；他們奔跑卻不困倦，行走卻不疲乏。", ref: "以賽亞書 40:31", reflect: "等候緊嘅事，神點樣俾你新力量？" },
  { text: "我將這些事告訴你們，是要叫你們在我裏面有平安。在世上，你們有苦難；但你們可以放心，我已經勝了世界。", ref: "約翰福音 16:33", reflect: "苦難之中，邊度有主嘅平安？" },
  { text: "我要向山舉目；我的幫助從何而來？我的幫助從造天地的耶和華而來。", ref: "詩篇 121:1-2", reflect: "今日抬頭望吓，幫助從邊度嚟？" },
  { text: "你所做的，要交託耶和華，你所謀的，就必成立。", ref: "箴言 16:3", reflect: "今日嘅計劃，交託咗未？" },
  { text: "求你指教我們怎樣數算自己的日子，好叫我們得著智慧的心。", ref: "詩篇 90:12", reflect: "今日嘅時間，最值得用喺邊度？" },
  { text: "世人哪，耶和華已指示你何為善。他向你所要的是甚麼呢？只要你行公義，好憐憫，存謙卑的心，與你的神同行。", ref: "彌迦書 6:8", reflect: "今日點樣行公義、好憐憫？" },
  { text: "聖靈所結的果子，就是仁愛、喜樂、和平、忍耐、恩慈、良善、信實、溫柔、節制。", ref: "加拉太書 5:22-23", reflect: "今日邊一種果子最需要結出嚟？" },
  { text: "神啊，求你為我造清潔的心，使我裏面重新有正直的靈。", ref: "詩篇 51:10", reflect: "心裏邊度需要神潔淨更新？" },
  { text: "在指望中要喜樂，在患難中要忍耐，禱告要恆切。", ref: "羅馬書 12:12", reflect: "邊件代禱事項要繼續恆切禱告？" },
  { text: "你們要將一切的憂慮卸給神，因為他顧念你們。", ref: "彼得前書 5:7", reflect: "而家最大嘅憂慮係乜？卸俾神啦。" },
  { text: "耶和華是我的亮光，是我的拯救，我還怕誰呢？耶和華是我性命的保障，我還怕誰呢？", ref: "詩篇 27:1", reflect: "亮光之下，邊個恐懼可以放低？" },
  { text: "你們不要記念從前的事，也不要思想古時的事。看哪，我要作一件新事；如今要發現，你們豈不知道嗎？我必在曠野開道路，在沙漠開江河。", ref: "以賽亞書 43:18-19", reflect: "神喺你生命做緊咩新事？" },
  { text: "應當一無掛慮，只要凡事藉着禱告、祈求，和感謝，將你們所要的告訴神。神所賜、出人意外的平安必在基督耶穌裏保守你們的心懷意念。", ref: "腓立比書 4:6-7", reflect: "將掛慮變成禱告，今日講俾神聽。" },
  { text: "我留下平安給你們；我將我的平安賜給你們。我所賜的，不像世人所賜的。你們心裏不要憂愁，也不要膽怯。", ref: "約翰福音 14:27", reflect: "主嘅平安同世界嘅平安有咩唔同？" },
  { text: "我的心哪，你要稱頌耶和華！不可忘記他的一切恩惠！他赦免你的一切罪孽，醫治你的一切疾病。", ref: "詩篇 103:2-3", reflect: "數算三樣唔好忘記嘅恩惠。" },
  { text: "無論做甚麼，都要從心裏作，像是給主做的，不是給人做的，", ref: "歌羅西書 3:23", reflect: "今日邊件平凡事可以為主而做？" },
  { text: "因為神賜給我們，不是膽怯的心，乃是剛強、仁愛、謹守的心。", ref: "提摩太後書 1:7", reflect: "今日邊一步需要剛強嘅心？" },
];

export const MOOD_VERSES: Record<string, { text: string; ref: string }> = {
  平安: { text: "我留下平安給你們；我將我的平安賜給你們。", ref: "約翰福音 14:27" },
  喜樂: { text: "要常常喜樂，不住地禱告，凡事謝恩。", ref: "帖撒羅尼迦前書 5:16-18" },
  疲倦: { text: "凡勞苦擔重擔的人可以到我這裏來，我就使你們得安息。", ref: "馬太福音 11:28" },
  憂慮: { text: "你們要將一切的憂慮卸給神，因為他顧念你們。", ref: "彼得前書 5:7" },
  傷心: { text: "耶和華靠近傷心的人，拯救靈性痛悔的人。", ref: "詩篇 34:18" },
  感恩: { text: "我的心哪，你要稱頌耶和華！不可忘記他的一切恩惠！", ref: "詩篇 103:2" },
  孤單: { text: "我總不撇下你，也不丟棄你。", ref: "希伯來書 13:5" },
  迷惘: { text: "你的話是我腳前的燈，是我路上的光。", ref: "詩篇 119:105" },
};
export const MOODS = Object.keys(MOOD_VERSES);

export const READING_PLANS: { id: string; name: [string, string, string]; desc: [string, string, string]; passages: string[] }[] = [
  {
    id: "nt30",
    name: ["30 日新約入門", "30 日新约入门", "30-Day New Testament Intro"],
    desc: ["每日一章，跟耶穌同初期教會行一轉", "每日一章，跟耶稣与初期教会走一遍", "One chapter a day through Jesus and the early church"],
    passages: ["馬太福音 1", "馬太福音 5", "馬太福音 6", "馬太福音 7", "馬可福音 1", "馬可福音 10", "路加福音 15", "路加福音 19", "約翰福音 1", "約翰福音 3", "約翰福音 10", "約翰福音 15", "約翰福音 17", "使徒行傳 1", "使徒行傳 2", "使徒行傳 4", "使徒行傳 9", "羅馬書 8", "羅馬書 12", "哥林多前書 13", "加拉太書 5", "以弗所書 6", "腓立比書 4", "歌羅西書 3", "希伯來書 11", "雅各書 1", "彼得前書 5", "約翰一書 4", "啟示錄 21", "啟示錄 22"],
  },
  {
    id: "psalm31",
    name: ["詩篇＋箴言 31 日", "诗篇＋箴言 31 日", "Psalms & Proverbs 31 Days"],
    desc: ["每日一篇詩篇加一章箴言，禱告同智慧並行", "每日一篇诗篇加一章箴言，祷告与智慧并行", "A psalm and a proverb a day"],
    passages: Array.from({ length: 31 }, (_, i) => `詩篇 ${i + 1}；箴言 ${i + 1}`),
  },
  {
    id: "year",
    name: ["一年讀經（自訂進度）", "一年读经（自订进度）", "One-Year Bible (custom pace)"],
    desc: ["自己定每日範圍，喺 66 卷地圖勾選進度", "自己定每日范围，在 66 卷地图勾选进度", "Set your own daily range; track books on the 66-book map"],
    passages: [],
  },
];

export const BIBLE_BOOKS: { name: string; chapters: number; testament: "old" | "new" }[] = [
  ["創世記", 50], ["出埃及記", 40], ["利未記", 27], ["民數記", 36], ["申命記", 34], ["約書亞記", 24], ["士師記", 21], ["路得記", 4], ["撒母耳記上", 31], ["撒母耳記下", 24], ["列王紀上", 22], ["列王紀下", 25], ["歷代志上", 29], ["歷代志下", 36], ["以斯拉記", 10], ["尼希米記", 13], ["以斯帖記", 10], ["約伯記", 42], ["詩篇", 150], ["箴言", 31], ["傳道書", 12], ["雅歌", 8], ["以賽亞書", 66], ["耶利米書", 52], ["耶利米哀歌", 5], ["以西結書", 48], ["但以理書", 12], ["何西阿書", 14], ["約珥書", 3], ["阿摩司書", 9], ["俄巴底亞書", 1], ["約拿書", 4], ["彌迦書", 7], ["那鴻書", 3], ["哈巴谷書", 3], ["西番雅書", 3], ["哈該書", 2], ["撒迦利亞書", 14], ["瑪拉基書", 4],
  ["馬太福音", 28], ["馬可福音", 16], ["路加福音", 24], ["約翰福音", 21], ["使徒行傳", 28], ["羅馬書", 16], ["哥林多前書", 16], ["哥林多後書", 13], ["加拉太書", 6], ["以弗所書", 6], ["腓立比書", 4], ["歌羅西書", 4], ["帖撒羅尼迦前書", 5], ["帖撒羅尼迦後書", 3], ["提摩太前書", 6], ["提摩太後書", 4], ["提多書", 3], ["腓利門書", 1], ["希伯來書", 13], ["雅各書", 5], ["彼得前書", 5], ["彼得後書", 3], ["約翰一書", 5], ["約翰二書", 1], ["約翰三書", 1], ["猶大書", 1], ["啟示錄", 22],
].map(([name, chapters], i) => ({ name: name as string, chapters: chapters as number, testament: i < 39 ? "old" : "new" }));

// 晨光傳播（本 App 係晨光附屬產品）公開入口，2027-01-01 由頻道總覽核實。
export const ML_SITE = "https://matthewksc1219.github.io/morning-light-media/";
export const ML_YOUTUBE = "https://www.youtube.com/@MorningLightMediaHK";
export const ML_BIBLE_JSON = "https://matthewksc1219.github.io/morning-light-media/assets/bible/cuv/";
// 晨光網站「每日金句 365 節」出處表（和合本 1919），經文即時向晨光網站攞。
export const ML_DAILY365_REFS: string[] = ["GEN 1:1", "PSA 1:1", "PSA 4:4", "GEN 1:27", "PSA 7:2", "PSA 9:6", "GEN 2:7", "PSA 10:14", "PSA 14:3", "GEN 12:2", "PSA 17:8", "PSA 18:21", "GEN 28:15", "PSA 18:49", "PSA 21:5", "GEN 50:20", "PSA 22:20", "PSA 25:4", "EXO 14:14", "PSA 26:10", "PSA 29:4", "EXO 20:12", "PSA 31:9", "PSA 33:2", "DEU 6:5", "PSA 34:9", "PSA 35:15", "DEU 31:8", "PSA 37:3", "PSA 37:32", "JOS 1:9", "PSA 38:20", "PSA 40:13", "RUT 1:16", "PSA 43:1", "PSA 44:24", "1SA 16:7", "PSA 46:11", "PSA 49:5", "1CH 16:34", "PSA 50:14", "PSA 52:1", "2CH 7:14", "PSA 55:8", "PSA 57:2", "NEH 8:10", "PSA 59:8", "PSA 61:7", "JOB 19:25", "PSA 64:6", "PSA 66:12", "PSA 1:2", "PSA 68:13", "PSA 69:6", "PSA 19:1", "PSA 69:34", "PSA 71:21", "PSA 23:1", "PSA 73:5", "PSA 74:5", "PSA 23:4", "PSA 75:10", "PSA 77:17", "PSA 23:6", "PSA 78:25", "PSA 78:53", "PSA 27:1", "PSA 79:9", "PSA 81:5", "PSA 34:8", "PSA 83:9", "PSA 85:8", "PSA 37:5", "PSA 87:6", "PSA 89:9", "PSA 42:11", "PSA 89:37", "PSA 90:14", "PSA 46:1", "PSA 92:11", "PSA 94:19", "PSA 46:10", "PSA 96:13", "PSA 99:7", "PSA 51:10", "PSA 102:15", "PSA 103:16", "PSA 55:22", "PSA 104:22", "PSA 105:16", "PSA 62:1", "PSA 105:44", "PSA 106:27", "PSA 84:10", "PSA 107:9", "PSA 107:37", "PSA 90:12", "PSA 109:9", "PSA 110:6", "PSA 91:1", "PSA 113:7", "PSA 115:18", "PSA 100:3", "PSA 118:8", "PSA 119:8", "PSA 103:2", "PSA 119:36", "PSA 119:64", "PSA 118:24", "PSA 119:92", "PSA 119:121", "PSA 119:105", "PSA 119:149", "PSA 120:1", "PSA 121:1", "PSA 124:3", "PSA 129:3", "PSA 121:8", "PSA 132:12", "PSA 135:18", "PSA 127:1", "PSA 136:25", "PSA 139:10", "PSA 133:1", "PSA 141:2", "PSA 144:2", "PSA 139:14", "PSA 145:15", "PSA 147:13", "PSA 143:8", "PSA 149:7", "PRO 1:20", "PSA 145:18", "PRO 2:16", "PRO 3:24", "PRO 3:5", "PRO 4:17", "PRO 5:19", "PRO 3:6", "PRO 6:24", "PRO 7:17", "PRO 4:23", "PRO 8:18", "PRO 9:10", "PRO 15:1", "PRO 10:20", "PRO 11:16", "PRO 16:3", "PRO 12:13", "PRO 13:13", "PRO 17:17", "PRO 14:16", "PRO 15:10", "PRO 18:10", "PRO 16:6", "PRO 17:1", "ECC 3:1", "PRO 18:2", "PRO 19:7", "ECC 12:13", "PRO 20:6", "PRO 21:4", "ISA 9:6", "PRO 22:1", "PRO 22:29", "ISA 26:3", "PRO 23:28", "PRO 24:22", "ISA 40:31", "PRO 25:16", "PRO 26:16", "ISA 41:10", "PRO 27:17", "PRO 28:18", "ISA 43:2", "PRO 29:18", "PRO 30:19", "ISA 53:5", "PRO 31:15", "ISA 40:12", "ISA 55:8", "ISA 41:11", "ISA 42:10", "JER 29:11", "ISA 43:14", "ISA 44:14", "JER 33:3", "ISA 45:17", "ISA 47:8", "LAM 3:22", "ISA 48:21", "ISA 50:3", "LAM 3:23", "ISA 51:20", "ISA 53:11", "EZK 36:26", "ISA 55:11", "ISA 57:14", "DAN 12:3", "ISA 59:8", "ISA 60:16", "MIC 6:8", "ISA 62:11", "ISA 64:8", "HAB 3:19", "ISA 66:1", "JHN 1:10", "ZEP 3:17", "JHN 1:39", "JHN 2:16", "HAG 1:13", "JHN 3:21", "JHN 4:15", "ZEC 4:6", "JHN 4:43", "JHN 5:18", "MAL 3:10", "JHN 5:47", "JHN 6:28", "MAT 4:4", "JHN 6:58", "JHN 7:16", "MAT 5:3", "JHN 7:44", "JHN 8:21", "MAT 5:9", "JHN 8:50", "JHN 9:19", "MAT 5:14", "JHN 10:6", "JHN 10:36", "MAT 5:16", "JHN 11:22", "JHN 11:52", "MAT 6:33", "JHN 12:23", "JHN 13:1", "MAT 7:7", "JHN 13:29", "JHN 14:20", "MAT 11:28", "JHN 15:20", "JHN 16:23", "MAT 22:37", "JHN 17:20", "JHN 18:22", "MAT 28:19", "JHN 19:10", "JHN 19:39", "MAT 28:20", "JHN 20:26", "JHN 21:24", "MRK 10:27", "ROM 1:27", "ROM 2:24", "MRK 12:30", "ROM 3:25", "ROM 4:24", "LUK 1:37", "ROM 6:7", "ROM 7:13", "LUK 2:10", "ROM 8:16", "ROM 9:7", "LUK 10:27", "ROM 10:3", "ROM 11:12", "LUK 15:7", "ROM 12:6", "ROM 13:13", "LUK 19:10", "ROM 15:5", "ROM 16:2", "JHN 1:1", "MAT 1:3", "MAT 2:6", "JHN 1:14", "MAT 3:12", "MAT 4:24", "JHN 3:16", "MAT 5:33", "MAT 6:14", "JHN 6:35", "MAT 7:11", "MAT 8:11", "JHN 8:12", "MAT 9:5", "MAT 9:34", "JHN 10:10", "MAT 10:24", "MAT 11:10", "JHN 11:25", "MAT 12:11", "MAT 12:39", "JHN 14:6", "MAT 13:18", "MAT 13:46", "JHN 14:27", "MAT 14:16", "MAT 15:10", "JHN 15:5", "MAT 15:39", "MAT 17:1", "JHN 15:13", "MAT 18:3", "MAT 18:32", "JHN 16:33", "MAT 19:25", "MAT 20:24", "ACT 1:8", "MAT 21:18", "MAT 22:2", "ACT 2:38", "MAT 22:31", "MAT 23:15", "ACT 4:12", "MAT 24:6", "MAT 24:35", "ROM 5:8", "MAT 25:12", "MAT 25:40", "ROM 6:23", "MAT 26:22", "MAT 26:50", "ROM 8:28", "ROM 8:38", "ROM 10:9", "ROM 12:2", "ROM 15:13", "1CO 10:13", "1CO 13:4", "1CO 13:13", "1CO 16:14", "2CO 5:17", "2CO 12:9", "GAL 2:20", "GAL 5:22", "GAL 6:9", "EPH 2:8", "EPH 3:20", "EPH 4:32", "EPH 6:10", "PHP 4:6", "PHP 4:7", "PHP 4:13", "PHP 4:19", "COL 3:23", "1TH 5:16", "1TH 5:17", "1TH 5:18", "2TI 1:7", "2TI 3:16", "HEB 4:12", "HEB 11:1", "HEB 13:5", "JAS 1:5", "JAS 1:17", "1PE 5:7", "1PE 5:8", "1JN 1:9", "1JN 4:7", "1JN 4:19", "REV 3:20", "REV 21:4", "REV 22:13"];
export const BOOK_CODES: string[] = ["GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA", "1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO", "ECC", "SNG", "ISA", "JER", "LAM", "EZK", "DAN", "HOS", "JOL", "AMO", "OBA", "JON", "MIC", "NAM", "HAB", "ZEP", "HAG", "ZEC", "MAL", "MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS", "1PE", "2PE", "1JN", "2JN", "3JN", "JUD", "REV"];
export function mlRefLabel(codeRef: string): string {
  const [code = "", cv = ""] = codeRef.split(" ");
  const idx = BOOK_CODES.indexOf(code);
  return idx >= 0 ? `${BIBLE_BOOKS[idx]!.name} ${cv}` : codeRef;
}
export const ML_365_START = "2027-01-01";
export const TOTAL_CHAPTERS = 1189;

export interface ChapterRef { book: string; chapter: number; bookIndex: number }
export function chapterAt(index0: number): ChapterRef | null {
  let rest = index0;
  for (let i = 0; i < BIBLE_BOOKS.length; i++) {
    const book = BIBLE_BOOKS[i]!;
    if (rest < book.chapters) return { book: book.name, chapter: rest + 1, bookIndex: i };
    rest -= book.chapters;
  }
  return null;
}
// 晨光《365日讀經之旅》每日 3–4 章順序讀完 1,189 章；晨光未公開逐日章節表，
// 呢度按總章數平均分 365 日計算，實際播出以晨光為準。
export function plan365Day(day1: number): { label: string; from: ChapterRef; to: ChapterRef; count: number } | null {
  if (day1 < 1 || day1 > 365) return null;
  const start = Math.round(((day1 - 1) * TOTAL_CHAPTERS) / 365);
  const end = Math.round((day1 * TOTAL_CHAPTERS) / 365);
  const from = chapterAt(start);
  const to = chapterAt(end - 1);
  if (!from || !to) return null;
  const label = from.book === to.book
    ? (from.chapter === to.chapter ? `${from.book} ${from.chapter}` : `${from.book} ${from.chapter}–${to.chapter}`)
    : `${from.book} ${from.chapter} – ${to.book} ${to.chapter}`;
  return { label, from, to, count: end - start };
}
export function booksCompletedThrough(day1: number): string[] {
  const end = Math.round((Math.min(Math.max(day1, 0), 365) * TOTAL_CHAPTERS) / 365);
  const done: string[] = [];
  let acc = 0;
  for (const book of BIBLE_BOOKS) {
    acc += book.chapters;
    if (acc <= end) done.push(book.name);
  }
  return done;
}

export const PRAYER_TEMPLATES: { id: string; name: string; body: string }[] = [
  { id: "praise", name: "讚美", body: "主啊，我讚美祢——祢係信實、慈愛、滿有能力嘅神。今日我特別為＿＿＿稱頌祢。願我嘅心先定睛喺祢身上，唔係環境。" },
  { id: "confess", name: "認罪", body: "主啊，我承認自己喺＿＿＿上得罪咗祢。求祢赦免我，潔淨我嘅心，俾我力量離開呢個模式，重新跟從祢。" },
  { id: "thanks", name: "感恩", body: "多謝祢，主。今日我數算祢嘅恩惠：＿＿＿。我唔想忘記祢點樣看顧我，願感恩成為我嘅習慣。" },
  { id: "ask", name: "祈求", body: "主啊，我將＿＿＿交託俾祢。求祢按祢嘅旨意成就，俾我智慧同平安等候，唔好用自己嘅方法死撐。" },
  { id: "intercede", name: "代求", body: "主啊，我為＿＿＿禱告。求祢親自觸摸佢，俾佢力量、醫治同盼望；也俾我知道點樣實際關心佢。" },
  { id: "lament", name: "哀歌", body: "主啊，我而家好＿＿＿，我唔明白點解會咁。但我選擇嚟到祢面前，唔收埋眼淚。求祢靠近傷心嘅我，俾我捱過今日。" },
  { id: "sleep", name: "睡前安息", body: "主啊，今日交俾祢。做得好嘅多謝祢，做得唔好嘅求祢赦免。求祢保守我同我愛嘅人安然入睡，明早重新得力。" },
  { id: "psalm", name: "詩篇禱告引導", body: "讀一篇詩篇（例如詩篇 23／42／51／103）：①邊句最觸動我？②詩人向神表達咩情緒？③我跟住用自己嘅話，向神講同一件事：＿＿＿" },
];

export const DIMENSIONS = ["禱告", "讀經", "感恩", "敬拜", "分享"] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export const MILESTONES: Record<Dimension, { count: number; name: string }[]> = {
  禱告: [
    { count: 1, name: "開口禱告" }, { count: 10, name: "禱告習慣" }, { count: 30, name: "恆切禱告" }, { count: 100, name: "禱告守望者" }, { count: 300, name: "代禱勇士" },
  ],
  讀經: [
    { count: 1, name: "打開聖經" }, { count: 7, name: "一週讀經" }, { count: 30, name: "扎根真理" }, { count: 100, name: "查考聖經" }, { count: 300, name: "經文活水" },
  ],
  感恩: [
    { count: 1, name: "第一件感恩" }, { count: 7, name: "感恩一週" }, { count: 30, name: "凡事謝恩" }, { count: 100, name: "感恩祭壇" }, { count: 300, name: "不住感恩" },
  ],
  敬拜: [
    { count: 1, name: "獻上敬拜" }, { count: 10, name: "歌頌習慣" }, { count: 30, name: "心靈誠實" }, { count: 100, name: "敬拜者" }, { count: 300, name: "以讚美為祭" },
  ],
  分享: [
    { count: 1, name: "第一次分享" }, { count: 10, name: "分享祝福" }, { count: 30, name: "服事他人" }, { count: 100, name: "祝福管道" }, { count: 300, name: "愛人如己" },
  ],
};

export const STAGES: { name: string; minLevel: number; desc: string }[] = [
  { name: "種子", minLevel: 1, desc: "一粒種子落入土裏，開始親近神" },
  { name: "幼苗", minLevel: 3, desc: "破土而出，每日吸收真理陽光" },
  { name: "扎根", minLevel: 5, desc: "根向下扎，禱告同讀經成為習慣" },
  { name: "枝葉", minLevel: 8, desc: "枝葉茂盛，常在主裏面" },
  { name: "開花", minLevel: 12, desc: "生命散發基督嘅香氣" },
  { name: "結果", minLevel: 16, desc: "結出聖靈果子，祝福身邊人" },
  { name: "豐盛", minLevel: 21, desc: "果子纍纍，分享唔停" },
  { name: "守望", minLevel: 27, desc: "為人守望代禱，扶持軟弱者" },
  { name: "榮光", minLevel: 34, desc: "返照主嘅榮光，榮神益人" },
];

export const TASK_TEMPLATES: { name: string; dimension: Dimension; recordType: string; points: number; schedule: string; desc: string }[] = [
  { name: "敬拜一首", dimension: "敬拜", recordType: "check", points: 10, schedule: "daily", desc: "唱／聽一首敬拜歌，專心獻上" },
  { name: "背誦金句", dimension: "讀經", recordType: "check", points: 10, schedule: "daily", desc: "背一節經文，藏喺心裏" },
  { name: "為一人代禱", dimension: "禱告", recordType: "text", points: 10, schedule: "daily", desc: "寫低為邊個禱告" },
  { name: "默想經文", dimension: "讀經", recordType: "minutes", points: 10, schedule: "daily", desc: "安靜默想今日經文幾分鐘" },
  { name: "認罪省察", dimension: "禱告", recordType: "text", points: 10, schedule: "daily", desc: "省察今日，認罪悔改" },
  { name: "讀屬靈書", dimension: "讀經", recordType: "number", points: 10, schedule: "daily", desc: "記錄讀咗幾多頁／章" },
  { name: "探訪關心一人", dimension: "分享", recordType: "text", points: 15, schedule: "weekly", desc: "主動關心一個人" },
  { name: "行一件小善事", dimension: "分享", recordType: "text", points: 10, schedule: "daily", desc: "今日為人做一件小事" },
  { name: "禁食禱告", dimension: "禱告", recordType: "check", points: 20, schedule: "weekly", desc: "禁食一餐專心禱告（按身體情況）" },
  { name: "安息時段", dimension: "敬拜", recordType: "minutes", points: 10, schedule: "weekly", desc: "放下工作，享受安息" },
  { name: "主日崇拜", dimension: "敬拜", recordType: "check", points: 20, schedule: "weekly", desc: "主日敬拜神" },
  { name: "小組查經", dimension: "讀經", recordType: "check", points: 20, schedule: "weekly", desc: "同弟兄姊妹一齊查經" },
  { name: "奉獻記錄", dimension: "分享", recordType: "text", points: 10, schedule: "monthly", desc: "自己備忘（唔收款、唔顯示金額俾群組）" },
];

export const ROADMAP: { title: string; value: string; decision: string }[] = [
  { title: "下一批第 1：群組版加強", value: "真正群組感恩牆、代禱鏈、逐項私隱控制、組長跟進儀表板（邊個今日未分享只溫和提示組長，唔排名唔羞辱）。", decision: "需要你決定：開唔開群組帳戶、組員點樣加入、邊啲內容預設可分享。" },
  { title: "下一批第 2：雲端同步與多裝置", value: "同一帳戶手機／平板記錄同步、自動備份與還原、匯出匯入加強。", decision: "需要你決定：雲端私隱取向、帳戶方式；靈修札記屬敏感內容，會先講清加密安排。" },
  { title: "下一批第 3：提醒加強", value: "加入主畫面後推播可行性、日曆提醒同步、早午晚禱智能提醒時間學習（只按你設定，唔追蹤）。", decision: "需要你決定：授權瀏覽器通知／日曆權限與否。" },
  { title: "下一批第 4：教會曆與讀經計劃自動派發", value: "將臨期、預苦期、復活節、聖誕及一年讀經每日自動派經文範圍。", decision: "需要你決定：跟邊個教會曆傳統、讀經計劃版本。" },
  { title: "下一批第 5：敬拜配套", value: "敬拜歌單、詩篇朗讀、睡前安息音樂入口整合。", decision: "需要你決定：用邊個音樂平台歌單、版權來源。" },
  { title: "下一批第 6：AI 靈修反思助手", value: "預設關閉、自備 Key 只存裝置、只作反思問題與整理札記、神學把關提示、唔冒充牧者輔導。", decision: "需要你決定：開唔開、用邊間供應商 Key；預設關閉。" },
];

// UI dictionary: [繁體, 簡體, English]
export const STR: Record<string, [string, string, string]> = {
  status: ["狀態", "状态", "Status"],
  today: ["今日任務", "今日任务", "Today"],
  tree: ["成長樹", "成长树", "Growth Tree"],
  footprint: ["足跡", "足迹", "Footprint"],
  records: ["記錄", "记录", "Records"],
  verseToday: ["今日經文", "今日经文", "Verse of the Day"],
  points: ["晨光點數", "晨光点数", "Morning Points"],
  level: ["等級", "等级", "Level"],
  streak: ["最近連續", "最近连续", "Current streak"],
  totalDays: ["累計靈修日", "累计灵修日", "Total devotion days"],
  days: ["日", "日", "days"],
  todayLights: ["今日五方面光效", "今日五方面光效", "Today's five lights"],
  lifeSeason: ["生命季節・進化之路", "生命季节・进化之路", "Life Seasons"],
  current: ["目前", "目前", "Current"],
  reached: ["已達", "已达", "Reached"],
  nextTitle: ["下一階段", "下一阶段", "Next stage"],
  morning: ["早禱", "早祷", "Morning Prayer"],
  reading: ["讀經＋靈修札記", "读经＋灵修札记", "Bible Reading & Journal"],
  midday: ["午禱", "午祷", "Midday Prayer"],
  evening: ["晚禱", "晚祷", "Evening Prayer"],
  gratitude: ["感恩事項", "感恩事项", "Gratitude"],
  done: ["完成", "完成", "Done"],
  save: ["保存", "保存", "Save"],
  saved: ["已保存", "已保存", "Saved"],
  copyShare: ["複製分享文字", "复制分享文字", "Copy share text"],
  copied: ["已複製，可以貼去群組", "已复制，可以贴去群组", "Copied — paste it to your group"],
  extras: ["延伸任務（可選）", "延伸任务（可选）", "Optional extras"],
  prayerList: ["代禱清單", "代祷清单", "Prayer List"],
  addPrayer: ["新增代禱事項", "新增代祷事项", "Add prayer item"],
  answered: ["已蒙應允", "已蒙应允", "Answered"],
  prayToday: ["今日已代禱", "今日已代祷", "Prayed today"],
  settings: ["設定", "设置", "Settings"],
  export: ["匯出數據", "导出数据", "Export data"],
  search: ["搜尋記錄…", "搜寻记录…", "Search records…"],
  all: ["全部", "全部", "All"],
  journal: ["札記", "札记", "Journal"],
  prayer: ["禱告", "祷告", "Prayer"],
  edit: ["編輯／補寫", "编辑／补写", "Edit / backfill"],
  delete: ["刪除", "删除", "Delete"],
  cancel: ["取消", "取消", "Cancel"],
  confirm: ["確認", "确认", "Confirm"],
  close: ["收起", "收起", "Close"],
  backToday: ["返今日", "返今日", "Back to today"],
  prevDay: ["前一日", "前一日", "Previous day"],
  nextDay: ["後一日", "后一日", "Next day"],
  moodToday: ["今日心情", "今日心情", "Today's mood"],
  timer: ["安靜計時", "安静计时", "Quiet timer"],
  start: ["開始", "开始", "Start"],
  pause: ["暫停", "暂停", "Pause"],
  reset: ["重設", "重设", "Reset"],
  minutes: ["分鐘", "分钟", "min"],
  templates: ["禱告範本庫", "祷告范本库", "Prayer templates"],
  applyTemplate: ["套用範本", "套用范本", "Apply"],
  memorize: ["金句背誦卡", "金句背诵卡", "Memorize cards"],
  addToMemorize: ["加入背誦清單", "加入背诵清单", "Add to memorize list"],
  remember: ["記得", "记得", "I remember"],
  notYet: ["未記得", "未记得", "Not yet"],
  reveal: ["顯示全文", "显示全文", "Reveal"],
  hideWords: ["遮字練習", "遮字练习", "Hide words"],
  shareCard: ["分享卡 PNG", "分享卡 PNG", "Share card PNG"],
  copyText: ["複製文字", "复制文字", "Copy text"],
  readAloud: ["朗讀", "朗读", "Read aloud"],
  voiceInput: ["語音輸入", "语音输入", "Voice input"],
  weeklyReview: ["本週回顧", "本周回顾", "Weekly review"],
  monthlyReview: ["每月回顧", "每月回顾", "Monthly review"],
  calendar: ["月曆熱力圖", "月历热力图", "Calendar"],
  completionRate: ["完成率", "完成率", "Completion"],
  growthCurve: ["點數成長曲線", "点数成长曲线", "Points growth"],
  dimensionTotals: ["五方面累計次數", "五方面累计次数", "Five-dimension totals"],
  customTasks: ["自訂任務", "自订任务", "Custom tasks"],
  addCustom: ["新增自訂任務", "新增自订任务", "Add custom task"],
  templateLibrary: ["任務範本庫", "任务范本库", "Task templates"],
  notifications: ["通知中心", "通知中心", "Notifications"],
  markAllRead: ["全部已讀", "全部已读", "Mark all read"],
  clearAll: ["清除全部", "清除全部", "Clear all"],
  noNotif: ["暫時冇提示", "暂时没有提示", "No notifications yet"],
  roadmap: ["配套路線圖（下一批）", "配套路线图（下一批）", "Roadmap (next batches)"],
  privacyNote: ["記錄存喺呢個 App 嘅伺服器，每位成員只睇到自己嘅記錄；標記「可分享」嘅感恩／代禱先會俾已登入群組成員睇刪減版，訪客乜都睇唔到。冇廣告、唔追蹤。提示只喺開住 App 時運作；熄 App 推播未接通。", "资料只存在这个 App，没有广告、不追踪。提示只在开着 App 时运作；关闭 App 推送未接通。", "Data stays in this app. No ads, no tracking. Reminders work while the app is open; push when closed is not connected yet."],
  sabbath: ["安息日模式", "安息日模式", "Sabbath mode"],
  privacyMode: ["私密模式（遮住札記）", "私密模式（遮住札记）", "Private mode (hide journal)"],
  companion: ["配套功能", "配套功能", "Companion features"],
  graceReview: ["恩典回顧・舊日感恩", "恩典回顾・旧日感恩", "Grace review"],
  challenges: ["靈修挑戰", "灵修挑战", "Challenges"],
  bibleMap: ["讀經進度地圖（66 卷）", "读经进度地图（66 卷）", "Bible progress map (66 books)"],
  worshipNotes: ["主日崇拜／小組查經筆記", "主日崇拜／小组查经笔记", "Worship / group notes"],
  copywriting: ["經文字帖／一頁靈修紙", "经文字帖／一页灵修纸", "Copybook / one-page sheet"],
  sharePack: ["本週感恩分享包", "本周感恩分享包", "Weekly gratitude share pack"],
  wallpaper: ["季節壁紙下載", "季节壁纸下载", "Season wallpaper"],
  badges: ["成就徽章", "成就徽章", "Badges"],
  insights: ["統計洞察", "统计洞察", "Insights"],
  customLinks: ["自訂入口連結", "自订入口链接", "Custom links"],
  importBackup: ["匯入 JSON 還原備份", "导入 JSON 还原备份", "Import JSON backup"],
  testNotif: ["測試提示", "测试提示", "Test notifications"],
  generalMode: ["一般模式", "一般模式", "Simple mode"],
  advancedMode: ["進階模式", "进阶模式", "Advanced mode"],
  fontSize: ["字體大小", "字体大小", "Font size"],
  theme: ["主題", "主题", "Theme"],
  darkGold: ["深色暖金", "深色暖金", "Dark warm gold"],
  lightCard: ["淺色暖卡", "浅色暖卡", "Light warm card"],
  language: ["語言", "语言", "Language"],
  reduceMotion: ["減少動畫", "减少动画", "Reduce motion"],
  highContrast: ["高對比", "高对比", "High contrast"],
  reminderTimes: ["提醒時間（App 內提示）", "提醒时间（App 内提示）", "Reminder times (in-app)"],
  quietHours: ["安靜時段", "安静时段", "Quiet hours"],
  lowStim: ["低刺激模式（只顯示鈴鐺數字）", "低刺激模式（只显示铃铛数字）", "Low-stimulation mode (badge only)"],
  restoreCore: ["還原核心五項", "还原核心五项", "Restore core five"],
  loading: ["載入中…", "载入中…", "Loading…"],
  emptyRecords: ["未有記錄。完成今日第一項任務，呢度就會有你嘅足跡。", "未有记录。完成今日第一项任务，这里就会有你的足迹。", "No records yet. Finish today's first task and your footprint starts here."],
  skip: ["略過", "略过", "Skip"],
  snooze10: ["10 分鐘後再提", "10 分钟后再提", "Remind in 10 min"],
  notToday: ["今日不再提", "今日不再提", "Not again today"],
  startNow: ["而家開始", "现在开始", "Start now"],
  later: ["稍後", "稍后", "Later"],
  celebrate: ["今日五方面全亮！", "今日五方面全亮！", "All five lights lit today!"],
  welcomeBack: ["歡迎回來，今日由一節經文重新開始就好。", "欢迎回来，今日由一节经文重新开始就好。", "Welcome back. Start again today with one verse."],
  helpPrompt: ["如果你而家好辛苦，請即刻聯絡信任嘅人、牧者或專業人士傾吓，你唔使一個人捱。", "如果你现在很辛苦，请立刻联络信任的人、牧者或专业人士聊聊，你不用一个人撑。", "If you are struggling right now, please reach out to someone you trust, a pastor, or a professional. You don't have to carry this alone."],
};

export function tr(lang: Lang, key: string): string {
  const row = STR[key];
  if (!row) return key;
  return lang === "hant" ? row[0] : lang === "hans" ? row[1] : row[2];
}
