/* ==========================================================================
   無人機工作派遣與休假管制系統 - 資料結構、常用預設庫與範例資料 (data.js)
   ========================================================================== */

const STORAGE_KEY = "drone_dispatch_system_v1";

const CLASS_TYPES = [
  "團體班",
  "團體班經濟班",
  "1V1班",
  "1V1eco班"
];

// 陪考表3上顯示的班別簡稱對照
const EXAM_CLASS_SHORT = {
  "團體班": "團課",
  "團體班經濟班": "團經",
  "1V1班": "1v1",
  "1V1eco班": "1v1eco"
};

// 教學常用固定時段 (對齊表3所有時段，一鍵快選)
const TEACHING_TIME_SLOTS = [
  { label: "09:00~10:30", start: "09:00", end: "10:30" },
  { label: "10:40~12:10", start: "10:40", end: "12:10" },
  { label: "13:00~14:30", start: "13:00", end: "14:30" },
  { label: "14:40~16:10", start: "14:40", end: "16:10" },
  { label: "16:00~17:30", start: "16:00", end: "17:30" }
];

const DEFAULT_SETTINGS = {
  defaultOrigin: "鹿港",
  defaultCoach: "C. Chen_",
  defaultExamVenue: "弘光科技大學",
  evKmPerUnit: 6,        // 電車電費公式：每幾公里
  evPricePerUnit: 5,     // 電車電費公式：乘以幾元
  table2Prefix: "無人機任務休假日",
  table3Prefix: "無人機任務&采羽取毛",
  monthlyLeaveTarget: 12 // 每月固定休假參考天數
};

const DEFAULT_ROUTES = [
  {
    id: "rt-zz",
    name: "彰化鹿港中彰訓練場",
    areaName: "中彰",
    table2Label: "中彰",
    table2TextStyle: "blue",
    table3CardColor: "blue",
    origin: "鹿港",
    destination: "彰化鹿港中彰訓練場",
    kmOut: 0,
    kmBack: 0,
    kmTotal: 0,
    driveMinutes: 20,
    etag: 0,
    claimKm: false,
    hideBracketKm: true
  },
  {
    id: "rt-mzp",
    name: "台中南屯麻糍埔公園",
    areaName: "麻糍埔",
    table2Label: "南屯",
    table2TextStyle: "dark",
    table3CardColor: "yellow",
    origin: "鹿港",
    destination: "台中南屯麻糍埔公園",
    kmOut: 30,
    kmBack: 30,
    kmTotal: 60,
    driveMinutes: 70,
    etag: 2,
    claimKm: true,
    hideBracketKm: false
  },
  {
    id: "rt-hg",
    name: "台中沙鹿弘光科大（陪考）",
    areaName: "弘光科技大學",
    table2Label: "陪考",
    table2TextStyle: "white",
    table3CardColor: "purple",
    origin: "鹿港",
    destination: "台中沙鹿弘光陪考",
    kmOut: 33,
    kmBack: 33,
    kmTotal: 66,
    driveMinutes: 70,
    etag: 0,
    claimKm: true,
    hideBracketKm: false
  },
  {
    id: "rt-hw",
    name: "雲林虎尾訓練場",
    areaName: "虎尾",
    table2Label: "虎尾",
    table2TextStyle: "dark",
    table3CardColor: "yellow",
    origin: "鹿港",
    destination: "雲林虎尾訓練場",
    kmOut: 48,
    kmBack: 48,
    kmTotal: 96,
    driveMinutes: 90,
    etag: 28,
    claimKm: true,
    hideBracketKm: false
  },
  {
    id: "rt-xitun",
    name: "台中西屯創研26停車場",
    areaName: "西屯",
    table2Label: "台中",
    table2TextStyle: "white",
    table3CardColor: "blue",
    origin: "鹿港",
    destination: "台中西屯創研26停車場",
    kmOut: 33,
    kmBack: 33,
    kmTotal: 66,
    driveMinutes: 75,
    etag: 25,
    claimKm: false,
    hideBracketKm: false
  },
  {
    id: "rt-liujia",
    name: "台南六甲工研院南分院附近",
    areaName: "台南六甲",
    table2Label: "台南",
    table2TextStyle: "white",
    table3CardColor: "blue",
    origin: "鹿港",
    destination: "台南六甲工研院南分院附近",
    kmOut: 123,
    kmBack: 123,
    kmTotal: 246,
    driveMinutes: 180,
    etag: 182,
    claimKm: true,
    hideBracketKm: false
  }
];

const DEFAULT_STUDENTS = [
  { id: "st-1", name: "吳尚益", classType: "1V1班", defaultArea: "中彰", phone: "", details: "總堂數14堂，中彰場地訓練" },
  { id: "st-2", name: "廖建明", classType: "1V1班", defaultArea: "麻糍埔", phone: "", details: "G2 進階訓練 (17堂課)" },
  { id: "st-3", name: "黃俊泓", classType: "1V1班", defaultArea: "中彰", phone: "", details: "12堂課，含 C.考核" },
  { id: "st-4", name: "陳勝隆", classType: "團體班", defaultArea: "中彰", phone: "", details: "8堂團體班，含 C.考核" },
  { id: "st-5", name: "陳瑋志.柯怡如", classType: "團體班", defaultArea: "中彰", phone: "", details: "雙人同組 10堂課" },
  { id: "st-6", name: "楊國楚", classType: "1V1班", defaultArea: "麻糍埔", phone: "", details: "17堂課 (G2/G3)" },
  { id: "st-7", name: "林佑霖", classType: "1V1eco班", defaultArea: "麻糍埔", phone: "", details: "8堂課，南屯麻糍埔" },
  { id: "st-8", name: "陳岱彥", classType: "1V1班", defaultArea: "麻糍埔", phone: "", details: "G1/G2 術科訓練" },
  { id: "st-9", name: "李廣進", classType: "1V1班", defaultArea: "虎尾", phone: "", details: "17堂課，虎尾場地 C.考核" },
  { id: "st-10", name: "涂彥瑋", classType: "1V1班", defaultArea: "麻糍埔", phone: "", details: "Ia(姿態) G1.2.3 報考學員" },
  { id: "st-11", name: "張惠慈", classType: "團體班經濟班", defaultArea: "麻糍埔", phone: "", details: "8堂課，含 C.考核" },
  { id: "st-12", name: "汪依靜", classType: "1V1eco班", defaultArea: "麻糍埔", phone: "", details: "8堂課" },
  { id: "st-13", name: "李亞芝", classType: "1V1班", defaultArea: "麻糍埔", phone: "", details: "報考 I (GPS)" },
  { id: "st-14", name: "王藝樺", classType: "團體班", defaultArea: "中彰", phone: "", details: "報考 I (姿態)" }
];

function createSampleDatabase() {
  // 115年10月 (2026-10) 休假與節日設定 — 完整對齊上傳圖2與圖3
  const dayMeta = {
    "2026-10-01": { isLeave: true, holidayName: "", leaveNotes: "墨墨 全天\n大漠 全天" },
    "2026-10-05": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-10-06": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-10-08": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-10-09": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-10-10": { isLeave: false, holidayName: "雙十節", leaveNotes: "" },
    "2026-10-12": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-10-15": { isLeave: true, holidayName: "", leaveNotes: "9:00開戶" },
    "2026-10-21": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-10-23": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-10-25": { isLeave: false, holidayName: "光復節", leaveNotes: "" },
    "2026-10-26": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-10-27": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-10-29": { isLeave: true, holidayName: "", leaveNotes: "" },
    // 115年11月 部分示範休假日
    "2026-11-01": { isLeave: true, holidayName: "", leaveNotes: "固定排休" },
    "2026-11-02": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-11-04": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-11-08": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-11-12": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-11-14": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-11-21": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-11-28": { isLeave: true, holidayName: "", leaveNotes: "" },
    "2026-11-30": { isLeave: true, holidayName: "", leaveNotes: "" }
  };

  // 小工具：快速建立教學任務
  const makeTeach = (id, date, start, end, area, students, hasTraffic, cardColor) => {
    const isZZ = area === "中彰";
    const isHW = area === "虎尾";
    return {
      id,
      date,
      category: "teaching",
      startTime: start,
      endTime: end,
      teachingArea: area,
      table2Region: isZZ ? "中彰" : (isHW ? "虎尾" : "南屯"),
      cardColor: cardColor || (isZZ ? "blue" : "yellow"),
      studentsList: students, // [{ name, classType, detail }]
      studentExtraNote: "",
      hasTraffic,
      origin: "鹿港",
      destination: isZZ ? "彰化鹿港中彰訓練場" : (isHW ? "雲林虎尾訓練場" : "台中南屯麻糍埔公園"),
      kmOut: isZZ ? 0 : (isHW ? 48 : 30),
      kmBack: isZZ ? 0 : (isHW ? 48 : 30),
      kmTotal: isZZ ? 0 : (isHW ? 96 : 60),
      driveMinutes: isZZ ? 20 : (isHW ? 90 : 70),
      etag: isZZ ? 0 : (isHW ? 28 : 2),
      claimKm: !isZZ,
      hideBracketKm: isZZ,
      trafficNote: ""
    };
  };

  const tasks = [
    // ================= 115年10月 (完整還原表2 & 表3) =================
    makeTeach("t-1002-1", "2026-10-02", "14:40", "16:10", "麻糍埔", [
      { name: "廖建明", classType: "1V1班", detail: "17-11 G2" }
    ], true),
    makeTeach("t-1003-1", "2026-10-03", "10:40", "12:10", "中彰", [
      { name: "吳尚益", classType: "1V1班", detail: "14-8" }
    ], true),
    makeTeach("t-1003-2", "2026-10-03", "16:00", "17:30", "中彰", [
      { name: "黃俊泓", classType: "1V1班", detail: "12-7 C.考核" }
    ], false),
    makeTeach("t-1004-1", "2026-10-04", "16:00", "17:30", "中彰", [
      { name: "黃俊泓", classType: "1V1班", detail: "12-8" }
    ], true),
    makeTeach("t-1010-1", "2026-10-10", "10:40", "12:10", "中彰", [
      { name: "陳勝隆", classType: "團體班", detail: "8-1" },
      { name: "陳瑋志.柯怡如", classType: "團體班", detail: "10-1" }
    ], true),
    makeTeach("t-1010-2", "2026-10-10", "14:40", "16:10", "麻糍埔", [
      { name: "楊國楚", classType: "1V1班", detail: "17-12 G2" }
    ], true),
    makeTeach("t-1011-1", "2026-10-11", "10:40", "12:10", "中彰", [
      { name: "陳勝隆", classType: "團體班", detail: "8-2" },
      { name: "陳瑋志.柯怡如", classType: "團體班", detail: "10-2" }
    ], true),
    {
      id: "t-1012-1",
      date: "2026-10-12",
      category: "other",
      startTime: "09:00",
      endTime: "",
      title: "追蹤進度會議",
      customFields: [{ label: "形式", value: "線上/例行會議" }],
      notes: "",
      showOnTable2: false,
      table2Label: "",
      hasTraffic: false,
      origin: "鹿港",
      destination: "",
      kmOut: 0, kmBack: 0, kmTotal: 0, driveMinutes: 0, etag: 0,
      claimKm: false, hideBracketKm: false, trafficNote: ""
    },
    {
      id: "t-1013-1",
      date: "2026-10-13",
      category: "exam",
      startTime: "09:30",
      endTime: "",
      examVenue: "弘光科技大學",
      coachName: "C. Chen_",
      examinees: [
        { name: "李亞芝", classType: "1V1班", examDetail: "I (GPS) X" },
        { name: "王藝樺", classType: "團體班", examDetail: "I (姿態)" }
      ],
      hasTraffic: true,
      origin: "鹿港",
      destination: "台中沙鹿弘光陪考",
      kmOut: 33, kmBack: 33, kmTotal: 66, driveMinutes: 70, etag: 0,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    makeTeach("t-1013-2", "2026-10-13", "13:00", "14:30", "麻糍埔", [
      { name: "陳岱彥", classType: "1V1班", detail: "G1-1" }
    ], true),
    makeTeach("t-1014-1", "2026-10-14", "09:00", "10:30", "麻糍埔", [
      { name: "林佑霖", classType: "1V1eco班", detail: "8-6" }
    ], true),
    makeTeach("t-1014-2", "2026-10-14", "10:40", "12:10", "麻糍埔", [
      { name: "廖建明", classType: "1V1班", detail: "17-12 G2" }
    ], false),
    makeTeach("t-1014-3", "2026-10-14", "13:00", "14:30", "麻糍埔", [
      { name: "陳岱彥", classType: "1V1班", detail: "G1-2" }
    ], false),
    makeTeach("t-1016-1", "2026-10-16", "09:00", "10:30", "虎尾", [
      { name: "李廣進", classType: "1V1班", detail: "17-7 C.考核" }
    ], true),
    makeTeach("t-1017-1", "2026-10-17", "10:40", "12:10", "中彰", [
      { name: "陳勝隆", classType: "團體班", detail: "8-3 C.考核" },
      { name: "陳瑋志.柯怡如", classType: "團體班", detail: "10-3" }
    ], true),
    makeTeach("t-1018-1", "2026-10-18", "10:40", "12:10", "中彰", [
      { name: "陳勝隆", classType: "團體班", detail: "8-4" },
      { name: "陳瑋志.柯怡如", classType: "團體班", detail: "10-4" }
    ], true),
    makeTeach("t-1018-2", "2026-10-18", "14:40", "16:10", "麻糍埔", [
      { name: "陳岱彥", classType: "1V1班", detail: "G2-2" }
    ], true),
    makeTeach("t-1019-1", "2026-10-19", "09:00", "10:30", "麻糍埔", [
      { name: "涂彥瑋", classType: "1V1班", detail: "17-14 G3" }
    ], true),
    makeTeach("t-1019-2", "2026-10-19", "10:40", "12:10", "麻糍埔", [
      { name: "張惠慈", classType: "團體班經濟班", detail: "8-7 C.考核" }
    ], false),
    {
      id: "t-1019-3",
      date: "2026-10-19",
      category: "other",
      startTime: "09:00",
      endTime: "",
      title: "工研院烏山頭水庫案",
      customFields: [{ label: "專案備註", value: "前置作業追蹤" }],
      notes: "",
      showOnTable2: false,
      table2Label: "",
      hasTraffic: false,
      origin: "鹿港", destination: "", kmOut: 0, kmBack: 0, kmTotal: 0, driveMinutes: 0, etag: 0,
      claimKm: false, hideBracketKm: false, trafficNote: ""
    },
    {
      id: "t-1020-1",
      date: "2026-10-20",
      category: "exam",
      startTime: "09:30",
      endTime: "",
      examVenue: "弘光科技大學",
      coachName: "C. Chen_",
      examinees: [
        { name: "涂彥瑋", classType: "1V1班", examDetail: "Ia(姿態)\nG1.2.3" }
      ],
      hasTraffic: true,
      origin: "鹿港",
      destination: "台中沙鹿弘光陪考",
      kmOut: 33, kmBack: 33, kmTotal: 66, driveMinutes: 70, etag: 0,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    {
      id: "t-1022-1",
      date: "2026-10-22",
      category: "aerial",
      startTime: "09:00",
      endTime: "12:00",
      projectName: "新竹坡頭漁港航拍",
      shortLocation: "新竹",
      pilotMain: "獻",
      pilotSub: "C.",
      hasTraffic: true,
      origin: "鹿港",
      destination: "新竹坡頭漁港",
      kmOut: 115, kmBack: 115, kmTotal: 230, driveMinutes: 170, etag: 145,
      claimKm: true, hideBracketKm: false, trafficNote: "新竹坡頭漁港航拍"
    },
    makeTeach("t-1024-1", "2026-10-24", "10:40", "12:10", "中彰", [
      { name: "陳勝隆", classType: "團體班", detail: "8-5" },
      { name: "陳瑋志.柯怡如", classType: "團體班", detail: "10-5" }
    ], true),
    makeTeach("t-1024-2", "2026-10-24", "14:40", "16:10", "麻糍埔", [
      { name: "陳岱彥", classType: "1V1班", detail: "G2-2" }
    ], true),
    makeTeach("t-1025-1", "2026-10-25", "10:40", "12:10", "中彰", [
      { name: "陳勝隆", classType: "團體班", detail: "8-6" },
      { name: "陳瑋志.柯怡如", classType: "團體班", detail: "10-6" }
    ], true),
    {
      id: "t-1026-1",
      date: "2026-10-26",
      category: "other",
      startTime: "09:00",
      endTime: "",
      title: "追蹤進度會議",
      customFields: [],
      notes: "",
      showOnTable2: false,
      table2Label: "",
      hasTraffic: false,
      origin: "鹿港", destination: "", kmOut: 0, kmBack: 0, kmTotal: 0, driveMinutes: 0, etag: 0,
      claimKm: false, hideBracketKm: false, trafficNote: ""
    },
    makeTeach("t-1028-1", "2026-10-28", "09:00", "10:30", "麻糍埔", [
      { name: "廖建明", classType: "1V1班", detail: "17-13 G3" }
    ], true),
    makeTeach("t-1030-1", "2026-10-30", "10:40", "12:10", "麻糍埔", [
      { name: "楊國楚", classType: "1V1班", detail: "17-13 G3" }
    ], true),
    makeTeach("t-1031-1", "2026-10-31", "10:40", "12:10", "中彰", [
      { name: "陳勝隆", classType: "團體班", detail: "8-7 C.考核" },
      { name: "陳瑋志.柯怡如", classType: "團體班", detail: "10-7" }
    ], true),
    makeTeach("t-1031-2", "2026-10-31", "14:40", "16:10", "麻糍埔", [
      { name: "汪依靜", classType: "1V1eco班", detail: "8-4" }
    ], true, "pink"),

    // ================= 115年11月 (完整還原表1 每一筆交通與金額：$3219) =================
    {
      id: "t-1103-1",
      date: "2026-11-03",
      category: "exam",
      startTime: "09:30", endTime: "",
      examVenue: "弘光科技大學", coachName: "C. Chen_",
      examinees: [{ name: "陳勝隆", classType: "團體班", examDetail: "I (GPS)" }],
      hasTraffic: true, origin: "鹿港", destination: "台中沙鹿弘光陪考",
      kmOut: 33, kmBack: 33, kmTotal: 66, driveMinutes: 70, etag: 0,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    {
      id: "t-1105-1",
      date: "2026-11-05",
      category: "aerial",
      startTime: "09:00", endTime: "16:00",
      projectName: "水湳案測繪航拍", shortLocation: "台中",
      pilotMain: "獻", pilotSub: "C.",
      hasTraffic: true, origin: "鹿港", destination: "台中西屯創研26停車場",
      kmOut: 33, kmBack: 33, kmTotal: 66, driveMinutes: 75, etag: 25,
      claimKm: false, hideBracketKm: false, trafficNote: "水湳案測繪航拍"
    },
    {
      id: "t-1106-1",
      date: "2026-11-06",
      category: "other",
      startTime: "10:00", endTime: "12:00",
      title: "佳馨更換六軸鏡頭",
      customFields: [{ label: "地點", value: "彰化火車站、萊爾富彰慶店" }],
      notes: "器材維修交接",
      showOnTable2: true, table2Label: "彰化",
      hasTraffic: true, origin: "鹿港", destination: "彰化火車站、萊爾富彰慶店",
      kmOut: 12.5, kmBack: 12.5, kmTotal: 25, driveMinutes: 40, etag: 0,
      claimKm: true, hideBracketKm: false, trafficNote: "佳馨更換六軸鏡頭"
    },
    makeTeach("t-1107-1", "2026-11-07", "10:40", "12:10", "中彰", [
      { name: "陳瑋志.柯怡如", classType: "團體班", detail: "10-8" }
    ], true),
    {
      ...makeTeach("t-1109-1", "2026-11-09", "09:00", "10:30", "麻糍埔", [
        { name: "汪依靜", classType: "1V1eco班", detail: "現場風大取消" }
      ], true),
      trafficNote: "現場風大取消"
    },
    {
      id: "t-1110-1",
      date: "2026-11-10",
      category: "exam",
      startTime: "09:30", endTime: "",
      examVenue: "弘光科技大學", coachName: "C. Chen_",
      examinees: [{ name: "張惠慈", classType: "團體班經濟班", examDetail: "I (GPS)" }],
      hasTraffic: true, origin: "鹿港", destination: "台中沙鹿弘光陪考",
      kmOut: 33, kmBack: 33, kmTotal: 66, driveMinutes: 70, etag: 0,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    makeTeach("t-1111-1", "2026-11-11", "10:40", "12:10", "中彰", [
      { name: "吳尚益", classType: "1V1班", detail: "14-9" }
    ], true),
    makeTeach("t-1111-2", "2026-11-11", "14:40", "16:10", "麻糍埔", [
      { name: "汪依靜", classType: "1V1eco班", detail: "8-5" }
    ], true),
    makeTeach("t-1113-1", "2026-11-13", "10:40", "12:10", "中彰", [
      { name: "吳尚益", classType: "1V1班", detail: "14-10" }
    ], true),
    makeTeach("t-1115-1", "2026-11-15", "14:40", "16:10", "麻糍埔", [
      { name: "楊國楚", classType: "1V1班", detail: "17-14 G3" }
    ], true),
    makeTeach("t-1116-1", "2026-11-16", "10:40", "12:10", "中彰", [
      { name: "陳瑋志.柯怡如", classType: "團體班", detail: "10-9" }
    ], true),
    {
      id: "t-1117-1",
      date: "2026-11-17",
      category: "exam",
      startTime: "09:30", endTime: "",
      examVenue: "弘光科技大學", coachName: "C. Chen_",
      examinees: [{ name: "林佑霖", classType: "1V1eco班", examDetail: "I (GPS)" }],
      hasTraffic: true, origin: "鹿港", destination: "台中沙鹿弘光陪考",
      kmOut: 33, kmBack: 33, kmTotal: 66, driveMinutes: 70, etag: 0,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    makeTeach("t-1118-1", "2026-11-18", "10:40", "12:10", "中彰", [
      { name: "陳瑋志.柯怡如", classType: "團體班", detail: "10-10 C.考核" }
    ], true),
    {
      id: "t-1119-1",
      date: "2026-11-19",
      category: "aerial",
      startTime: "08:30", endTime: "16:30",
      projectName: "台南六甲工研院專案航拍(D1)", shortLocation: "台南",
      pilotMain: "C.", pilotSub: "獻",
      hasTraffic: true, origin: "鹿港", destination: "台南六甲工研院南分院附近",
      kmOut: 123, kmBack: 123, kmTotal: 246, driveMinutes: 180, etag: 182,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    {
      id: "t-1120-1",
      date: "2026-11-20",
      category: "aerial",
      startTime: "08:30", endTime: "16:30",
      projectName: "台南六甲鎮南宮周邊航拍(D2)", shortLocation: "台南",
      pilotMain: "C.", pilotSub: "獻",
      hasTraffic: true, origin: "鹿港", destination: "台南六甲鎮南宮仙公廟附近",
      kmOut: 122, kmBack: 122, kmTotal: 244, driveMinutes: 180, etag: 182,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    {
      id: "t-1122-1",
      date: "2026-11-22",
      category: "aerial",
      startTime: "08:30", endTime: "16:30",
      projectName: "台南六甲鎮南宮周邊航拍(D3)", shortLocation: "台南",
      pilotMain: "C.", pilotSub: "獻",
      hasTraffic: true, origin: "鹿港", destination: "台南六甲鎮南宮仙公廟附近",
      kmOut: 122, kmBack: 122, kmTotal: 244, driveMinutes: 180, etag: 182,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    makeTeach("t-1123-1", "2026-11-23", "10:40", "12:10", "中彰", [
      { name: "吳尚益", classType: "1V1班", detail: "14-11" }
    ], true),
    {
      id: "t-1124-1",
      date: "2026-11-24",
      category: "aerial",
      startTime: "08:30", endTime: "16:30",
      projectName: "台南六甲廣播電塔航拍(D4)", shortLocation: "台南",
      pilotMain: "C.", pilotSub: "獻",
      hasTraffic: true, origin: "鹿港", destination: "台南六甲廣播電塔附近",
      kmOut: 125, kmBack: 125, kmTotal: 250, driveMinutes: 185, etag: 182,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    {
      id: "t-1125-1",
      date: "2026-11-25",
      category: "aerial",
      startTime: "08:30", endTime: "16:30",
      projectName: "台南六甲廣播電塔航拍(D5)", shortLocation: "台南",
      pilotMain: "C.", pilotSub: "獻",
      hasTraffic: true, origin: "鹿港", destination: "台南六甲廣播電塔附近",
      kmOut: 125, kmBack: 125, kmTotal: 250, driveMinutes: 185, etag: 182,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    {
      id: "t-1126-1",
      date: "2026-11-26",
      category: "aerial",
      startTime: "08:30", endTime: "16:30",
      projectName: "台南六甲曾文街竹林航拍(D6)", shortLocation: "台南",
      pilotMain: "C.", pilotSub: "獻",
      hasTraffic: true, origin: "鹿港", destination: "台南六甲曾文街附近竹林",
      kmOut: 126, kmBack: 126, kmTotal: 252, driveMinutes: 185, etag: 182,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    },
    makeTeach("t-1127-1", "2026-11-27", "10:40", "12:10", "中彰", [
      { name: "吳尚益", classType: "1V1班", detail: "14-12" }
    ], true),
    {
      id: "t-1129-1",
      date: "2026-11-29",
      category: "aerial",
      startTime: "08:30", endTime: "16:30",
      projectName: "台南六甲曾文街航拍(D7)", shortLocation: "台南",
      pilotMain: "C.", pilotSub: "獻",
      hasTraffic: true, origin: "鹿港", destination: "台南六甲曾文街某段路旁",
      kmOut: 125, kmBack: 125, kmTotal: 252, driveMinutes: 185, etag: 182,
      claimKm: true, hideBracketKm: false, trafficNote: ""
    }
  ];

  const otherExpenses = [
    {
      id: "exp-11-1",
      yearMonth: "2026-11",
      description: "P4P電池維修寄至高雄尤娜運費",
      amount: 130,
      note: "GZ-03488415"
    }
  ];

  return {
    settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
    routes: JSON.parse(JSON.stringify(DEFAULT_ROUTES)),
    students: JSON.parse(JSON.stringify(DEFAULT_STUDENTS)),
    dayMeta,
    tasks,
    otherExpenses
  };
}

function loadDatabase() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        routes: Array.isArray(parsed.routes) ? parsed.routes : JSON.parse(JSON.stringify(DEFAULT_ROUTES)),
        students: Array.isArray(parsed.students) ? parsed.students : JSON.parse(JSON.stringify(DEFAULT_STUDENTS)),
        dayMeta: parsed.dayMeta || {},
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        otherExpenses: Array.isArray(parsed.otherExpenses) ? parsed.otherExpenses : []
      };
    }
  } catch (err) {
    console.warn("讀取本機資料失敗，改用預設範例資料：", err);
  }
  const initial = createSampleDatabase();
  saveDatabase(initial);
  return initial;
}

function saveDatabase(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error("儲存資料至 localStorage 失敗：", err);
  }
}
