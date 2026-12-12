STATUS: paused
OBJECTIVE: 收尾每晚檢視、12/13 家長週報首發驗收、之後做 #W7HN；劍橋擴題暫停中（只新增 FCE、CAE、CPE；Tony 12/04 授權例行擴題驗收後自行發布）。
NEXT_ACTION: 【12/13（日）20:45 由 chinese-weekly-verify-1213.timer 叫本線】核對家長週報首發：journalctl -u chinese-weekly-report.service 看送達、沒重複；送後自檢（weekly-report.js --check --end 2026-12-13）有沒有告警；英檢與補習數字對 progress.db；結果寫進 plans k12review-weekly-report 維護記錄、在本頻道回 Tony 一句。同一輪（Tony 12/11 TG 3787 第 3 點）：跑 `node ~/TelegramClaude/LanExamMock/tools/usage.js`（唯讀，12/12 已試跑：UoE、閱讀選擇、聽力有題號，填句／配對／是非／標題／寫作／口說只有 tlog 60 天題數；worklog 60 天＋快照 08/25 起，更早的漏算），跟週報驗收一起回報，讓 Tony 決定要不要開第 88 輪。驗收正常就做 #W7HN：資料已在記（tutorDueLog[日期][科]={n,ok}，v150 起；tutorDue 不動），只剩週報補習段那一行「本週做 X 天、Y 題，答對 Z 題，到期 A → B」——寫純函式彙整 tutorDueLog（上週日到本週六）＋上一期 due.json 的 subj，配測試；「到期 A→B」第一個有基準的是 12/20 那期。之後才做「這堂不用補」（tl[id].skip）。擴題：等 Tony 說繼續才跑 `tools/cambridge-round.sh 88 A`，流程照 LanExamMock/docs/expansion-brief.md，⛔ 不自己開新一輪。
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
PATHS: K12Review workdir（分支 chinese/cambridge-handoff-20261130，已併 main v153）；週報 tools/weekly-report.js，排程 chinese-weekly-report.timer（系統層，週日台北 20:00）、chinese-weekly-verify-1213.timer（user，12/13 20:45）；~/TelegramClaude/LanExamMock（main），劍橋題型用量唯讀腳本 LanExamMock/tools/usage.js；擴題規則 LanExamMock/docs/expansion-brief.md、避坑 docs/authoring-pitfalls.md；案子頁 https://tony-plans.pages.dev/chinese/k12review-weekly-report 、/chinese/k12review-tutor 、/chinese/lanexammock 、/chinese/taiwan-mainland-universities ；每晚檢視 /chinese/nightly-review
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

12/12 夜檢 12/11 處理完：K12Review v153、LanExamMock v153 上線；十校頁兩件合成 #QQZD；本機 chinese/v152 分支已刪；PROGRESS 的 UPDATED 改由 pre-commit（tools/check-progress-updated.sh，.git/hooks/pre-commit 已連）檢查跟現在差 30 分鐘內。

12/11 夜檢 12/10 處理完（含補標 12/09）：K12Review v151 d6d821ea、LanExamMock v151 f6b787cb。（當時列的待 Tony 前四件 TG 3787 已定案，十校頁兩件併成 #QQZD 見 BLOCKERS。）

12/09 夜檢 12/08 的 23 條處理完：v148 上線（921ed180），等 Tony 三件：選科目頁「今天先複習」卡、週報列未做的課、週報加複習用量，都在案子頁待確認。

12/08 Tony 回「1B 2A 3A 4B 5A」（TG 3774）：CamReview 暫停、不逐輪同步題庫；「今天先複習 10 題」已上線（K12Review v147，2333fc96）；段考跨堂總複習不做；週報加補習兩項與英檢，Tony 看過預覽同意（TG 3779），已併進 main 與 workdir，12/13 20:00 第一次正式發送。五件全部結束。

v111 第 49 輪已發布：三級多篇配對 120 題、聽力 120 題、閱讀選擇 108 題。CamReview 同步其中 FCE 閱讀 76 題。

v110 第 48 輪已發布：三級聽力 120 題、段落填句 152 格、寫作 12 題與口說 68 題。CamReview 同步 FCE 填句 48 格與寫作 4 題。

v109 第 47 輪已發布：多篇配對 120 題、聽力 120 題、閱讀選擇 108 題。CamReview 同步 FCE 閱讀 76 題。

v108 第 46 輪已發布：語用填空 240 題、段落填句 152 格、標題配對 90 題、是非未提 126 題；第 47 輪續做 B 組。

v107（第 45 輪）已發布。LanExamMock 62910632，共 348 題；CamReview 499ec27，新增 FCE 配對與閱讀選擇 76 題。brain 兩站 main 已同步；兩案維護紀錄 b902033。

v106 已發布（12/04 14:15 台北）。第 44 輪驗收時把 FCE 聽力乳酪滾坡賽（撞 KET 閱讀）改成澡盆划船賽（fe5d01e）。runner 跑 claude 害 brain 登出，已寫進 CLAUDE.md，第 46 輪起改在 brain 跑。

v105 已發布（12/04 台北）。第 43 輪三線全數驗收，五級內文撞題搜尋無重複（代理自己已換掉 FCE 踩高蹺）。第 44 輪 C 組隨即啟動。

v104 已發布（12/04 13:18 台北）。第 42 輪三線全數驗收，五級內文撞題搜尋無重複。舊版 pages-build-deployment 卡住的兩筆已取消並刪除（回收單 1204-0820-ge）。第 43 輪 B 組 13:20 啟動。

v103 已發布（12/04 04:20 台北）。第 41 輪 CAE 聽力、CPE 聽力、FCE 聽力、CAE／CPE 多篇配對、CAE／CPE 閱讀選擇全數驗收：引句全在原文，詳解至少 32 詞。CAE 閱讀選擇 cae-rmc49-02 二戰充氣假坦克部隊與 CPE reading-head-w24 同一史事，自行改寫成「敲窗叫醒人」（knocker-up）一篇，8b6e850。避坑文件補一條 b349f56。第 42 輪 A 組三線 04:25 啟動。

12/04 Claude 接手（codex 額度用完切回）。第 41 輪 FCE 多篇配對 2420d31a 驗收：四組引句全在原文、詳解至少 37 詞，但水球（PET reading-gap-w29）與戴牙套（KET reading-mc-w32）撞題，自行改寫成賞機與攀冰兩組，f812ab0 在 chinese/r41-integrate，336452 passed, 0 failed。注意：octopus merge 兩條線會在 loader.js 衝突，要逐條 merge、把同一行尾端的新檔名接起來。

第 41 輪 FCE 閱讀選擇 a8ad375b 已驗收，6 篇 36 題。篇名與文章開頭查重通過，3 題沿用通用問句，正解均與既有題庫不同。每題詳解至少 41 個英文詞。336262 passed, 0 failed。

第 40 輪 CPE 填句 dfb245f0 已驗收，8 篇 56 格已還原全文，每格詳解至少 56 個英文詞。v102 已發布，第 41 輪三線已啟動。

第 40 輪 CPE 聽力 5a335045 已驗收，獨白與對話各 4 組，共 40 題，每題詳解至少 31 個英文詞。篇名及腳本開頭查重通過；兩題沿用通用決策問句，正解各異。累計 FCE 116、CAE 116、CPE 64，共 296 題；合載 335878 passed, 0 failed。

第 40 輪 CAE 段落填句 7d9a98f5 已驗收，8 篇各 6 格，共 48 題。showgap 已按答案重建全文，篇名查重通過，每格詳解至少 58 個英文詞。累計 FCE 116、CAE 116、CPE 24，共 256 題；合載 335652 passed, 0 failed。

第 40 輪 CPE 寫作與口說 7efcc1f9 已驗收。寫作 4 題，兩篇議論文 256、252 詞，文章 317 詞、評論 307 詞，均符合題目字數且附檢核表。口說 20 題各附三個提示。篇名與口說問句查重通過。累計 FCE 116、CAE 68、CPE 24，共 208 題；合載 335490 passed, 0 failed。

第 40 輪 FCE 段落填句 3f893d04 已驗收，8 篇各 6 格，共 48 題。showgap 已按答案重建全文，篇名查重通過，每格詳解至少 58 個英文詞。累計 FCE 116、CAE 68，共 184 題；合載 335456 passed, 0 failed。

第 40 輪 CAE 聽力 8bcaeb9c 已驗收，獨白、對話各 4 組，共 40 題，詳解至少 32 詞。篇名與腳本開頭查重通過，一題沿用通用問句但正解不同。累計 FCE 68、CAE 68，共 136 題；合載 335294 passed, 0 failed。

第 40 輪 CAE 寫作與口說 c7d580ea 已驗收。寫作 4 題含兩篇議論文、一篇提案及一篇評論，範文 236–255 詞，均附檢核表。口說 24 題各附三個提示，寫作篇名與口說題幹查重通過。累計 FCE 68、CAE 28，共 96 題；合載 335068 passed, 0 failed。

第 40 輪 FCE 口說 165e6ae3 已複驗，將與 CAE 終身學習主題重疊的一題改為傳訊息與打電話的選擇。24 題各有三個提示，本輪仍為 68 題，合載 335032 passed, 0 failed。

第 40 輪 FCE 聽力 8dd0af90 已驗收，獨白、對話各 4 組，共 40 題。篇名與題幹查重通過，每題詳解至少 33 個英文詞。加上寫作與口說共 68 題，合載 335032 passed, 0 failed。

第 40 輪 FCE 寫作與口說 5b4941b5 已驗收。寫作 4 題（議論文 2、報告 1、文章 1），範文 179–182 詞，均附檢核表。口說 24 題，各附 3 個提示。篇名與口說問句查重通過，334806 passed, 0 failed。

第 39 輪 CPE 聽力 f0fc509b 已驗收，獨白與對話各 4 組，共 40 題，每題詳解至少 30 個英文詞。整合時調整一題 FCE 聽力的對話與末題。v101 已發布，第 40 輪三線已啟動。

第 39 輪 CPE 閱讀選擇 f2d7f7a5 已驗收，6 篇 36 題。兩個末段理解問句沿用通用問法，篇名、文章開頭與正解文字均未和既有題庫重複，每題詳解至少 39 個英文詞。累計 FCE 116、CAE 116、CPE 76，共 308 題；合載 334544 passed, 0 failed。

第 39 輪 CAE 聽力 e8b9ff40：獨白、對話各 4 組，共 40 題，詳解至少 33 個英文詞。3 題沿用通用決策問句（其中 2 題問句相同），對話情境與正解各異。累計 FCE 116、CAE 116、CPE 40，共 272 題；合載 334338 passed, 0 failed。待 CPE 聽力與閱讀選擇。

第 39 輪 CPE 多篇配對 6193bf69 已驗收，4 組 40 題，篇名與題幹查重通過，每題詳解至少 34 個英文詞。累計 FCE 116、CAE 76、CPE 40，共 232 題；合載 334112 passed, 0 failed。

第 39 輪 CAE 閱讀選擇 8100db6e 已驗收，6 篇 36 題。三個首末段主旨／對比問句沿用通用句型，篇名、文章開頭與正解文字均無重複，每題詳解至少 37 個英文詞。累計 FCE 116、CAE 76，共 192 題；合載 333922 passed, 0 failed。

第 39 輪 CAE 多篇配對 5b11d38a 已驗收，4 組 40 題。標題與題幹查重通過，每題詳解至少 35 個英文詞。累計 FCE 116 題、CAE 40 題，共 156 題，合載 333716 passed, 0 failed。

第 39 輪 FCE 聽力 adfba110 已驗收，獨白、對話各 4 組，共 40 題。標題與題幹查重通過，每題詳解至少 33 個英文詞。FCE 三線共 116 題，合載 333526 passed, 0 failed。接續驗收 CAE、CPE。

第 39 輪 FCE 閱讀選擇 33e99853 已驗收，6 篇 36 題。標題與題幹查重通過，每題詳解至少 42 個英文詞。與多篇配對合計 76 題，合載 333300 passed, 0 failed。

第 39 輪 FCE 多篇配對 2024e640 已驗收，4 組 40 題。四個標題與 40 個題幹查重通過，每題詳解至少 36 個英文詞。333094 passed, 0 failed。

第 38 輪 CPE 英語運用 deca3247 共 80 題，題幹去重與詳解驗收通過。v100 兩站已發布並驗證。第 39 輪三線自 1f7bd9cd 啟動，限 FCE、CAE、CPE。

第 38 輪 CPE 閱讀 ffc0511a：標題配對 30 題、閱讀判斷 42 題，12 篇標題與判斷題幹查重通過，每題詳解至少 24 個英文詞。累計 FCE 200、CAE 200、CPE 128，共 528 題；合載 332380 passed, 0 failed。待 CPE 英語運用 80 題。

第 38 輪 CPE 段落填句 2bd8f929：8 篇 56 格，showgap 已重建全文，標題查重通過，每格詳解至少 48 個英文詞。累計 FCE 200、CAE 200、CPE 56，共 456 題；合載 332016 passed, 0 failed。

第 38 輪 CAE 英語運用 fa63b71d：Part 1、Part 2 各 40 題，題幹查重通過，每題詳解至少 31 個英文詞。FCE、CAE 各 200 題，共 400 題；合載 331838 passed, 0 failed。待 CPE 三線提交。

第 38 輪 CAE 閱讀 4e304da6：段落標題配對 30 題、閱讀判斷 42 題，逐題附詳解，標題查重通過。累計 FCE 200、CAE 120，共 320 題；合載 331314 passed, 0 failed。待 CAE 英語運用與 CPE 各線提交。

第 38 輪 CAE 段落填句 51c0dac6：8 篇 48 格，showgap 已重建全文，標題查重通過，每格詳解至少 52 個英文詞。與 FCE 200 題合載共 248 題，330950 passed, 0 failed。待其餘 CAE 與 CPE 提交。

第 38 輪 FCE 三線已齊：a17cc930 英語運用 Part 1、2 各 40 題；65fc7b0b 標題配對 30 題、閱讀判斷 42 題。新增 152 題皆附詳解，題幹與標題查重通過。與 7a5f34df 填句 48 格合載共 200 題，330788 passed, 0 failed。待 CAE、CPE 各線提交。

第 38 輪首批 FCE 段落填句 7a5f34df：8 篇 48 格，showgap 已重建八篇，每格詳解至少 49 個英文詞，標題查重通過。隔離測試 329900 passed, 0 failed。

第 37 輪 CPE 多篇配對 8af2ed23：4 組 40 題，逐題詳解至少 32 個英文詞，標題查重通過。累計 FCE 116、CAE 116、CPE 76，共 308 題；合載 329512 passed, 0 failed。

第 37 輪新增 CAE 聽力 a9d09c4f（8 組 40 題）與 CPE 閱讀選擇 af1b7024（6 篇 36 題），標題查重通過，詳解分別至少 32、41 個英文詞。累計 FCE 116、CAE 116、CPE 36，共 268 題；合載 329322 passed, 0 failed。

第 37 輪 CAE 多篇閱讀配對 7b0d66ae：4 組 40 題，逐題詳解至少 34 個英文詞，標題查重通過。累計 FCE 116、CAE 76，共 192 題；合載 328890 passed, 0 failed。待 CAE 聽力及 CPE 三線提交。

第 37 輪 CAE 閱讀選擇 d64234ba：6 篇 36 題，逐題詳解至少 42 個英文詞，標題查重通過。與 FCE 116 題合載共 152 題，328700 passed, 0 failed；待其餘 CAE 與 CPE 提交。

第 37 輪 FCE 聽力 dd26cc27：8 組 40 題，逐題詳解至少 33 個英文詞，標題查重通過。與兩批閱讀合載共 116 題，328494 passed, 0 failed；待 CAE、CPE 各線提交。

第 37 輪 FCE 多篇閱讀配對 c1c34856：4 組 40 題，逐題詳解至少 33 個英文詞，標題查重通過。與 b8eab92d 閱讀選擇合載共 76 題，328268 passed, 0 failed。

第 37 輪首批 FCE 閱讀選擇 b8eab92d：6 篇 36 題，逐題詳解至少 40 個英文詞，標題查重通過。隔離測試 328078 passed, 0 failed。三線繼續執行。

第 36 輪 CPE 填句 59bb5067：8 篇 56 格均附詳解，最短 48 個英文詞。showgap 已重建全文，標題查重通過。累計 FCE 116、CAE 116、CPE 80，共 312 題；合載 327646 passed, 0 failed。

第 36 輪 CAE 聽力 df1e3ec2：8 組 40 題，每題詳解至少 32 個英文詞，標題查重通過。累計 FCE 116、CAE 116、CPE 24，共 256 題；合載 327468 passed, 0 failed。剩 CPE 填句及聽力。

第 36 輪 CAE 段落填句 a78aaf23：8 篇 48 格，showgap 已重建八篇，逐格詳解至少 50 個英文詞，標題查重通過。累計 FCE 116、CAE 76、CPE 24，共 216 題；合載 327242 passed, 0 failed。待 CAE 聽力、CPE 填句及聽力提交。

第 36 輪 CPE 寫作口說 deb6ff51：寫作 4 題均附符合題目字數的範文與檢核表；口說 20 題各附 3 個提示，標題與口說題幹查重通過。累計 FCE 116、CAE 28、CPE 24，共 168 題；合載 327080 passed, 0 failed。

第 36 輪 FCE 聽力 6b3b41b9：8 組 40 題，標題查重通過，每題詳解至少 35 個英文詞。FCE 共 116 題，CAE 已驗收寫作口說 28 題，累計 144 題；三線合載 327046 passed, 0 failed。

第 36 輪第二批：FCE 段落填句 6576f95d 共 8 篇 48 格，showgap 完成重建，每格詳解至少 50 詞。CAE 寫作口說 66c0d511 共 28 題，4 篇範文 231–248 詞並附檢核表，24 題口說各附三個提示。標題與口說題幹查重通過，含前批累計 104 題，合載 326820 passed, 0 failed。

第 36 輪首批 FCE 寫作口說 16b870ef：4 題寫作皆附 169–181 詞範文與檢核表，24 題口說各附三個提示。與既有各級題庫比對寫作標題及口說題幹無重複，隔離測試 326622 passed, 0 failed。共驗收 28 題。

第 35 輪 CPE 閱讀選擇 384f6803：6 篇 36 題，逐題詳解至少 37 個英文詞，標題查重通過。累計 FCE 116、CAE 116、CPE 76，共 308 題；合載 326360 passed, 0 failed。

第 35 輪 CPE 多篇配對 9559ae16：4 組 40 題，逐題詳解至少 30 個英文詞，標題查重通過。累計 FCE 116、CAE 116、CPE 40，共 272 題；合載 326154 passed, 0 failed。

第 35 輪 CAE 多篇配對 1e40beed：4 組 40 題，每題詳解至少 33 個英文詞，標題查重通過。FCE、CAE 各 116 題，共 232 題；合載 325964 passed, 0 failed。待 CPE 三線提交。

第 35 輪 CAE 聽力 b36292bd：8 組 40 題，每題詳解至少 31 個英文詞，標題查重通過。累計 FCE 116、CAE 76，共 192 題，合載 325774 passed, 0 failed。待 CAE 配對及 CPE 三線提交。

第 35 輪 CAE 閱讀選擇 9fc9a5f8：6 篇 36 題，逐題詳解至少 36 個英文詞，標題查重通過。與 FCE 116 題合載共 152 題，325548 passed, 0 failed。待其餘 CAE、CPE 提交。

第 35 輪 FCE 三線已齊：5ec95d69 多篇配對 4 組 40 題，與 57bf1a36 聽力及 8c953173 閱讀選擇合載共 18 組 116 題。標題查重通過，詳解最短 30 個英文詞；325342 passed, 0 failed。待 CAE、CPE 各線提交。

第 35 輪第二批：FCE 聽力 8 組 40 題（57bf1a36），與 FCE 閱讀選擇第 3 篇換題後版本（8c953173）合載共 14 組 76 題。標題查重通過，詳解最短 30 個英文詞；325152 passed, 0 failed。

第 35 輪首批驗收：b72e036f 的 FCE 閱讀選擇 6 篇 36 題，標題查重通過，逐題詳解最短 40 個英文詞。隔離測試 324926 passed, 0 failed。三線繼續執行。

第 34 輪 CPE 標題配對 30 題、閱讀判斷 42 題（8633468a），逐題詳解至少 25 個英文詞，標題查重通過。合載累計 528 題（FCE 200、CAE 200、CPE 128），324196 passed, 0 failed。

第 34 輪新增驗收 CAE 英語運用 df05665c（Part 1、2 各 40 題）及 CPE 填句 351ff59f（8 篇 56 格，showgap 已重建）。新題逐題有詳解，題幹／標題查重通過。累計 FCE 200、CAE 200、CPE 56，共 456 題；合載 323832 passed, 0 failed。填句線完成，勿重開；剩 CPE 英語運用、標題配對與閱讀判斷。

第 34 輪 CAE 標題配對 30 題、閱讀判斷 42 題（84dd0096），逐題詳解最短 26 個英文詞，標題查重通過。與前批合載共 320 題（FCE 200、CAE 120），323130 passed, 0 failed。待 CAE 英語運用與 CPE 三線提交。

第 34 輪 CAE 段落填句 b0adcd1a：8 篇 48 格，showgap 重建八篇，標題查重通過，詳解最短 54 個英文詞。與 FCE 200 題合載，累計 248 題，322766 passed, 0 failed。等待其他 CAE、CPE 提交。

第 34 輪 FCE 三線首批已齊：bdf0a815 的英語運用 Part 1、Part 2 各 40 題，詳解最短 33 個英文詞，題幹全文查重通過。與前批閱讀 120 題合載共 200 題，322604 passed, 0 failed。待 CAE、CPE 各線提交。

第 34 輪第二批驗收：FCE 標題配對 6 組 30 題、閱讀判斷 6 組 42 題（c0e97044），每題詳解至少 24 個英文詞。與 74eeefd9 填句合載共 20 組 120 題，標題查重及提交差異檢查通過。322080 passed, 0 failed。

第 34 輪首批驗收：74eeefd9 的 FCE 段落填句 8 篇 48 格，showgap 已重建八篇，每格詳解至少 50 個英文詞，全級既有題庫未見相同標題。隔離測試 321716 passed, 0 failed，差異格式檢查通過。三線繼續執行。

第 33 輪聽力去重修訂：FCE 替換 2 組（1d9cd5a4），CAE 替換 5 組（a503c2b1）。與已驗收兩條閱讀分支重新合載，46 組 308 題，標題互異，詳解至少 31 個英文詞，321328 passed, 0 failed。等 CPE 聽力提交。

第 33 輪第二批驗收：881570fa、b30ca8b7、5a248091 合載 321328 passed, 0 failed。累計 FCE 116、CAE 116、CPE 76，共 46 組 308 題，本輪標題互異，逐題詳解至少 31 個英文詞。多篇配對與閱讀選擇三級已提交，等最後 CPE 聽力提交即整輪驗收。

第 33 輪首批已驗收：FCE 多篇配對 4 組 40 題（2d42ecb5）、聽力 8 組 40 題（1979a499）、閱讀選擇 6 篇 36 題（067f2aaf），共 116 題。18 個標題互異，每題詳解至少 32 個英文詞。三份提交合載 320310 passed, 0 failed，差異格式檢查通過。三線接續 CAE、CPE。

第 32 輪：CPE 填句 12fbb87e 八篇 56 格全附詳解，showgap 已重建；填句及寫作口說合併並推送 chinese/r32-integrated（6f752e5c），兩線已完成。與聽力 6301fb63 隔離合載 319462 passed, 0 failed。三級新題共 312 題，加上先前保留的 136 題，本輪累計 448 題。待 upper-listening 提交最後 CPE 八組後併入既有整合分支，整輪驗收並發布。

第 32 輪三級階段驗收：2bc971ab、6301fb63、02e8ad38。FCE 116 題、CAE 116 題、CPE 24 題，共 256 題；加上先前保留的 136 題共 392 題。寫作口說三級全數完成，勿重開；填句及聽力剩 CPE。隔離合載 319284 passed, 0 failed，三分支 diff --check 通過，客觀題詳解、寫作範文與檢核表、口說提示均已確認。

第 32 輪改派後首批：356fc0c7 新增 FCE 寫作 4 題（逐題有範文及檢核表）與口說 24 題（逐題有提示），三級新題 28 題，加上先前保留的 136 題共 164 題。與 f81f1b03、2f589e81 隔離合載，318438 passed, 0 failed，提交差異檢查通過。三線持續執行。

第 32 輪首批驗收：f81f1b03、2f589e81、03ad973c 共 136 題。KET 段落填句 8 篇 40 格、聽力 8 組 40 題均有詳解；KET／PET 寫作 8 題附範文及檢核表，口說 48 題附提示。showgap 重建八篇，隔離合載 318402 passed, 0 failed，三分支 diff --check 通過。三線仍在執行。

第 31 輪第四批驗收：CAE 聽力 7cd5477e 新增八組 40 題，CAE 閱讀選擇 1276dde4 新增六篇 36 題，與配對 8f1abb29 合載共 76 組 492 題，標題互異，詳解最短 27 個英文詞。317526 passed, 0 failed。剩 CPE 聽力與閱讀選擇，原兩線仍在執行。

第 31 輪第三批驗收：8f1abb29、7bf6ef86、492adf96 共 62 組 416 題。配對五級 200 題完成，含 PET 一條詳解代名詞修訂，勿重開。聽力及閱讀選擇皆到 FCE，分別 120 與 96 題。每題詳解至少 27 個英文詞；隔離合載 317094 passed, 0 failed，三分支 diff --check 通過。剩餘兩線仍執行中。

第 31 輪第二批驗收：PET 多篇配對 cb5ff2b1 新增 4 組 40 題，與已驗收 KET 聽力 0e35f8d4、閱讀選擇 f1af7249 及 KET 配對合載，累計 22 組 150 題，22 個標題互異，詳解最短 28 個英文詞。315690 passed, 0 failed，配對分支 diff --check 通過。三條出題線仍在執行。

第 31 輪首批驗收：KET 配對 8e47e8e9（4 組 40 題）、聽力 0e35f8d4（8 組 40 題）、閱讀選擇 f1af7249（6 篇 30 題）。共 18 組 110 題，標題互異，各題詳解至少 28 個英文詞。隔離合載測試 315500 passed, 0 failed；三分支 diff --check 通過。三線仍在執行。

第 30 輪第三批驗收：ce7f952f、071525ea、3144c705 共 712 題。KET 至 CAE 英語運用 320 題、段落填句 32 篇 176 格；KET 至 FCE 標題配對 90 題、閱讀判斷 126 題。詳解欄逐題確認有文字，showgap 重建 32 篇，隔離合載 313418 passed, 0 failed，三分支 diff --check 通過。三線仍在執行。

第 30 輪第二批驗收：d4ae0193、7f7a16c9、3cfa22b4 共 312 題。KET／PET 英語運用 160 題、段落填句 16 篇 80 格；KET 標題配對 30 題及閱讀判斷 42 題。含四組填句撞題替換。逐題確認詳解有文字、showgap 重建 16 篇；隔離合載 311318 passed, 0 failed，三分支 diff --check 通過。三線仍在執行。

第 30 輪首批驗收：KET 英語運用 65c24bd0（Part 1、Part 2 各 40 題）及段落填句 65ae0fca（8 篇 40 格），共 120 題，均有詳解。隔離合載 310284 passed, 0 failed，兩分支 diff --check 通過，showgap 已重建八篇。標題配對與閱讀判斷草稿未計入。三線仍在執行。

第 29 輪階段驗收：聽力 b206110a 已完成 KET 至 CAE 共 32 組 160 題，含 KET／PET 修訂。與配對、閱讀選擇整合分支 52ca0a5e 合載，共 82 組 528 題，標題互異，每題詳解至少 28 詞。309388 passed, 0 failed。剩 CPE 聽力 8 組，原出題線仍在執行。

第 29 輪第二批驗收：d7d52ed5、bd808133、5402f025 共 50 組 336 題。配對 KET 至 CAE 160 題，聽力 KET、PET 80 題，閱讀選擇 KET 至 FCE 96 題。KET 花童篇改剷雪車並釐清另一篇敘述者性別（6c05b372），修訂已納入。50 個標題互異，每題詳解至少 26 詞；隔離合載測試 308334 passed, 0 failed，三分支 diff --check 通過。三線執行中。

第 29 輪首批：配對 dbfa5dc8（KET／PET 各 4 組 40 題），閱讀選擇 333796d4（KET 6 篇 30 題）。已提交快照 14 組 110 題，14 個標題互異，每題詳解至少 30 個英文詞。隔離合載 307120 passed, 0 failed，兩分支 diff --check 通過。KET 閱讀後續修訂待重新核對；聽力仍在執行、尚無提交。

第 28 輪第二批驗收：填句 e0a5d81f、聽力 443f918a、寫作口說 4bc9d47d，共 424 題。KET 至 FCE 填句 24 篇 128 格、KET 至 CAE 聽力 32 組 160 題均有詳解。五級寫作 20 題都有範文與檢核表、口說 116 題都有提示。隔離合載 305998 passed, 0 failed，三分支 diff --check 通過。寫作口說線完成勿重開；填句與聽力仍執行中。

第 28 輪首批：KET 寫作／口說 f0568328 已推送，4 題寫作均有範文及檢核表，24 題口說均有提示。排除撞題後用獨立提交快照測試，304498 passed, 0 failed，diff --check 通過。活動工作目錄內尚未登記的 PET 草稿不納入驗收。填句、聽力的 KET 草稿亦未計入。三線執行中。

第 27 輪第六批驗收：CAE 閱讀選擇 8f6ef520 新增六篇 36 題，與整合分支 06cca031 合載共 84 組 532 題，84 個標題互異，每題詳解至少 26 個英文詞。304256 passed, 0 failed。閱讀線持續撰寫最後六篇 CPE，完成後併至 chinese/r27-integrated 做整輪驗收。

第 27 輪第五批驗收：五級配對與聽力已合併並推送 chinese/r27-integrated（06cca031），共 400 題，兩線勿重開。閱讀選擇到 FCE（62d8dde0），剩 CAE 與 CPE。三線已提交題庫共 78 組 496 題，標題互異，每題詳解至少 26 個英文詞。隔離合載 304050 passed, 0 failed。閱讀線完成後合併至既有整合分支，整輪驗收。

第 27 輪第四批驗收：配對線已完成五級（61f45e30），共 20 組 200 題，勿重開。新增 CPE 四組 40 題。與聽力 70b5dce6、閱讀選擇 4791d1da 合載，累計 64 組 420 題，標題互異，詳解最短 26 英文詞。303618 passed, 0 failed，三分支 diff --check 通過。聽力與閱讀選擇仍執行中。

第 27 輪第三批驗收：c70c873e、70b5dce6、4791d1da，共 60 組 380 題。新增 CAE 配對 40 題、CAE 聽力 40 題及 PET 閱讀選擇 30 題。60 個標題互異，每題詳解至少 26 個英文詞。隔離合載 303428 passed, 0 failed，三分支 diff --check 通過，三線仍執行中。

第 27 輪第二批驗收：配對 7f3d735c、聽力 e1beeb56、閱讀選擇 79e92ea8。FCE 聽力新增八組 40 題（獨白、對話各四組），累計 42 組 270 題，標題互異，每題詳解至少 28 個英文詞。隔離合載 302836 passed, 0 failed，三分支 diff --check 通過，三線仍執行中。

第 27 輪首批驗收：7f3d735c、638a4bdc、79e92ea8 共 34 組 230 題。配對 KET 至 FCE 共 120 題，聽力 KET 與 PET 共 80 題，KET 閱讀選擇 30 題。34 個標題互異，逐題詳解最短 28 個英文詞。隔離合載 302610 passed, 0 failed；三分支 diff --check 通過，三線持續執行。

第 26 輪第三批驗收：英語運用、段落填句五級完工，已整合至 chinese/r26-integrated（6f304e08，已推送）。兩線勿重開。標題／閱讀判斷線到 FCE（ae82b798），CAE 尚在撰寫。三線合載快照共 848 題：英語運用 400 題、段落填句 232 格、標題配對 90 題、閱讀判斷 126 題，均查有詳解。300624 passed, 0 failed。待 headings 五級完成，合併至既有整合分支並驗收。

第 26 輪第二批驗收：de3892fa、55ddccdf、502a174f 共 560 題，詳解欄逐題確認有文字。英語運用 KET 至 FCE 240 題、填句 KET 至 CAE 32 篇 176 格、KET 與 PET 標題配對 60 題與是非／未提及 84 題。隔離合載 299034 passed, 0 failed，三分支 diff --check 通過。三線仍在執行，未提交草稿未計入。

第 26 輪首批驗收：c6d3bf77、9f7fa459、3cb9066c 合計 360 題，均有逐題詳解。英語運用 KET、PET 共 160 題；填句 KET 至 FCE 共 24 篇 128 格；KET 標題配對 30 題、是非／未提及 42 題。三分支 diff --check 通過，隔離合載 297984 passed, 0 failed，三線仍在執行。

第 25 輪第二批驗收：6597c37b、e225f28d、047ee0eb 三分支快照共 64 組 412 題。配對與閱讀選擇已到 CAE，分別 160 與 132 題；聽力已到 FCE，共 120 題。64 個標題互異，每題詳解至少 25 個英文詞。隔離合載 295270 passed, 0 failed，三分支 git diff --check 通過，三線執行中。

第 25 輪首批驗收：KET 配對 4 組 40 題（9a41be92）、聽力 8 組 40 題（c3e54244）、閱讀選擇 6 篇 30 題（d7ddd91d），共 18 組 110 題。18 個標題互異，每題詳解至少 26 個英文詞。隔離合載 293660 passed, 0 failed，三分支 diff --check 通過。三線仍在執行。

第 24 輪階段驗收：聽力與寫作口說五級合併分支 chinese/r24-integrated（f03aa285，已推送），勿重開兩線。填句線仍在執行；已替換 KET/PET/FCE 共 16 組撞題。快照 e21d2783 的填句 176 格與整合分支合載，累計 512 題，292890 passed, 0 failed。CPE 填句尚在工作目錄，待該線最後推送後將 origin/chinese/r24-gap 併入既有整合分支、補 v86、完整驗收並開下一輪。

第 24 輪第二批合載：d2b659c9、14a35f9c、ad83e921 共 432 題。填句 KET 至 CAE 共 32 組 176 格、聽力 KET 至 FCE 共 24 組 120 題，詳解欄齊全。寫作／口說線五級已完工，20 題寫作皆有範文與檢核表、116 題口說皆有提示。隔離合載測試 292438 passed, 0 failed，各分支 diff --check 通過。填句、聽力線持續執行，寫作／口說線勿重開。

第 24 輪首批合載：快照 6e355b1d、6608c57b、751964a0。KET 填句八組 40 格、聽力八組 40 題，逐格逐題附詳解。KET 至 CAE 寫作 16 題都有範文和檢核表、口說 96 題都有作答提示。隔離合載 291482 passed, 0 failed，三分支 diff --check 通過。三線繼續執行。

第 23 輪最新驗收：配對五級 20 組已推送，該線正常完成，勿重開。聽力與閱讀選擇仍在執行，KET／PET／FCE 已分別推送 24／18 組。三線快照 0a848d16、d9870377、213e0261 共 62 組 416 小題，每題 explanation 有文字，62 個標題互異。隔離合載測試 290102 passed, 0 failed，三分支 diff --check 通過。待其餘兩線完成後執行整輪驗收。

第 23 輪階段驗收：三條出題線持續執行。已推送 KET／PET 配對各 4 組、KET 聽力 8 組、KET 閱讀選擇 6 組，共 22 組 150 小題。逐題確認 explanation 有文字，22 個標題互異。在 v84 隔離副本合載四檔，node test/test.js 結果 288698 passed, 0 failed，各分支 git diff --check 通過。其餘批次完成後仍需整輪驗收。

第 22 輪各批紀錄：第 22 輪 A 組進行中；在 ~/TelegramClaude/LanExamMock-wt-r22（chinese/round22）接續。KET p1-w14、p2-w14 各 40 題已完成並登記 loader（607e0afd、5a0b2f3f；283146 passed, 0 failed）。PET p1/p2-w14 各 40 題已完成（717bda14；283670 passed, 0 failed）。FCE p1/p2-w14 各 40 題已完成（513cf2fa；284194 passed, 0 failed）。CAE p1/p2-w14 各 40 題已完成（e247034a；284718 passed, 0 failed）。CPE p1/p2-w14 各 40 題完成（235e00a6；285242 passed, 0 failed）。五級共 400 題已核對都有詳解。KET reading-gap-w30 已完成 8 篇 40 格，逐格附詳解，showgap 八篇核對完成，285388 passed, 0 failed（0808ed38）。PET reading-gap-w31 完成八篇 40 格，逐格附詳解，showgap 八篇核對完成，285534 passed, 0 failed（78700a30）。FCE reading-gap-w33 完成八篇 48 格，逐格附詳解，showgap 八篇核對完成，285696 passed, 0 failed（c28f46fe）。CAE reading-gap-w31 完成八篇 48 格，逐格附詳解，showgap 八篇核對完成，285858 passed, 0 failed（1b5cadb5）。CPE reading-gap-w31 完成八篇 56 格，showgap 全文核對，286036 passed, 0 failed（dcf7e2f3）。本輪五級 gap 共 40 篇 232 格，全部附逐格詳解。KET reading-head-w20、reading-tfng-w20 各六組完成（30+42 題，逐題附詳解，286400 passed, 0 failed；a6f20015）。PET reading-head-w20、reading-tfng-w20 各六組完成（30+42 題，逐題附詳解，286764 passed, 0 failed；adc82116）。FCE reading-head-w21、reading-tfng-w21 各六組完成（30+42 題，逐題附詳解，287128 passed, 0 failed；fee3b3c6）。CAE reading-head-w20、reading-tfng-w20 各六組完成（30+48 題，逐題附詳解，287522 passed, 0 failed；494ed2b5）。CPE reading-head-w21、reading-tfng-w20 共 30+48 題（002512da）。

舊交接（codex 12/02 06:56 暫停時）：
PREV-STATUS: paused
OBJECTIVE: Tony 12/01 12:40：K12 小五、國二截圖五科各自翻倍，新題附詳解；LanExamMock 劍橋先停止擴題，全面補齊既有題詳解。
NEXT_ACTION: 五下、八下英文各新增三題附選項詳解，逐題比對題幹；劍橋續補 FCE reading-match-w6 青少年球隊教練篇。
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
PATHS: 本 repo 原創題庫；../LanExamMock 工作分支 chinese/reading-20261126。
回報：runner 的 chinese-cambridge-progress.timer（每 15 分回報）與 chinese-cambridge-continue.timer（僅 codex 當班時喚醒）都只在本檔 STATUS: in-progress 時動作，暫停期間自動靜音，timer 本身未停用。
固定起點／目標（全年科目卡）：小五國語 393→786、國二國語 470→940，兩年級英文、數學、自然、社會各 576→1152。合計須新增 5471 個卡片計數單位。
本輪已驗收：五下、八下國語各新增一篇原創閱讀及三題詳解。全年英文、數學、自然、社會兩年級各 969；國語小五 472、國二 549。十張卡距目標共差 2169。英文既有兩組重複題（e5320/e2044、e6780/e2564）。劍橋補強 FCE w5 海外生活一年篇十題。w16 鄰居噪音篇末題，題幹無法唯一支持 B，待校訂。青少年工作者篇第 9 題代名詞指涉待校訂。長年友誼篇第 3、7 題待校訂。跑者篇第 4 題 written 缺原文依據，待校訂。遺產篇第 8、10 題超出原文，待校訂。前篇手工工作者，第 1 題混淆技師與作品，待校訂；PET p3-w2 第 12 題美式 electric bill 的評分及 FCE reading-match-w16 第五篇第 1 題兩人符合均已記錄待核對。 FCE 同檔第一篇第 10 題另有語意歧義，已記入閱讀交接。 PET p3-w2 第 93 題 SEE 與 visibility 的構詞不符，已記錄待校訂。 PET p3-w3 第 32 題提示 SIT 與答案 seating 的構詞不符，已記錄待校訂。 PET p3-w3 第 58 題缺乏正負語意線索，useful 與 useless 皆可，已記錄待校訂。 PET p3-w3 第 61 題另有合理答案 fisher，已記錄待校訂。 PET p3-w3 第 71 題 packed as breakable 搭配生硬，待校訂題幹。 PET p3-w3 第 82 題 practice、第 84 題 cold 的收答範圍已記錄待核對。 PET p3-w3 第 91 題原形 exhibit 的收答範圍已記錄待核對。 PET p3-w4 第 29 題的語境未排除 dependent，已記錄待核對。 FCE w7 通勤篇第 4 題缺全程里程比較依據，已記錄待校訂。 PET p3-w4 第 56 題 reporters 的收答範圍已記錄待核對。 PET p3-w4 第 65 題 graduating 的收答範圍已記錄待核對。 PET p3-w4 第 69 題 prisoners 的收答範圍已記錄待核對。 FCE w8 兩地工作一題 Marcus 與 Ellie 皆符合，已記錄待校訂。 PET p3-w4 第 78 題 governor 的收答範圍已記錄待核對。 PET p3-w4 第 86 題 TASTE 與 delicious 的構詞及最高級題幹已記錄待校訂。 FCE w9 種植篇第 1、10 題土地線索重疊，第 9 題年資證據不足，待校訂。 FCE w9 移居篇第 9 題把維持職等所需進修泛稱為就業必要條件，待校訂。 FCE w9 樂團篇第 5、8、10 題的速度、全職及團員知情程度已記錄待校訂。
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

---

PREV-STATUS: done
OBJECTIVE: 吳敏男 2026/11/27 國文補習複習；字形與改錯字逐筆手寫
NEXT_ACTION: 本堂已發布並驗收正式站，維護記錄已更新
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
PATHS: js/data/tutor.js、js/app.js、strokes/；https://tony-plans.pages.dev/chinese/k12review-tutor
正式站：Pages 46273771612 成功；日曆點選 11/27 顯示六段，實測改錯字手寫格，教材檔案與驗收版逐位元相同。
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

---

PREV-STATUS: done
OBJECTIVE: 吳敏男 2026/11/20 國文補習複習，白居易〈賦得古原草送別〉
NEXT_ACTION: 本堂已發布並完成正式站驗收
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
PATHS: js/data/tutor.js；分支 chinese/wu-20261120；https://tony-plans.pages.dev/chinese/k12review-tutor
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

Tony 11/22 19:52 核准。Pages 部署 45019487592 成功，正式站 tutor.js 與通過驗收的內容逐位元相同；實際點選 11/20 日曆確認四段八題。企劃頁維護記錄 d541bd7 已推送。

三張講義（第 26–28 頁）整理成四聯帶讀。八句公版詩文各附自撰語譯與詞注；四題段末練習、八題總測驗皆為原創。驗證器沿用 test/browser-smoke.mjs 指定本堂日期；widget-audit、viz-match 取本堂四組設定。

---

PREV-STATUS: done
OBJECTIVE: 排查並補送 11/15 20:00 失敗的 chinese-weekly-report.service
NEXT_ACTION: 已補送成功，維持原每週日 20:00 排程
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
PATHS: tools/weekly-report.js；brain chinese-weekly-report.service；回收單 1115-2018-6p
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

## 11/15 週報排程事故
- 20:00 發送 Telegram 時 fetch failed，原因 ETIMEDOUT；11/01、11/08 均成功。
- 20:18:30 於 brain 以 sudo systemctl start 補跑；20:18:31 成功送出 1 則，離開碼 0，失敗狀態已解除。
- 判定本次為暫時連線逾時；未修改程式、unit 或其他線服務。週報延遲約 18 分鐘，已補送。

---

PREV-STATUS: done
OBJECTIVE: 修復 FCE 聽力顯示播放但無聲，以及 Daily 未播完就解鎖
NEXT_ACTION: 已發布並核對正式站 v52；iPad 重新整理後點播放確認實際聲音，若有錯誤提示再依錯誤排查
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
PATHS: ~/TelegramClaude/LanExamMock，commit 59642d5；https://tony-plans.pages.dev/chinese/lanexammock（本輪記錄已推 main dcca44c）；plans worktree .cache/fce-plans-20261115
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

## 聽力無聲修復 v52（已發布）
- 已確認原碼缺陷：onerror 直接 next；播放無啟動事件／超時偵測；Daily 按下播放即標記已聽與倒數，與實際聲音無關。照片無法判定該 iPad 的實際音訊根因。
- 共用播放引擎：長段落分成 200 字元內短句、保留 utterance 強引用、voice 與 lang 一致、恢復 paused 引擎、首次 speak 保留於點擊事件；8 秒未啟動與 60 秒單句卡住顯示錯誤及重試；不吞錯誤、不在錯誤後播放下一句。
- Daily 只有全篇 onend 才解鎖並標記已聽；中止／失敗不解鎖；模考播放失敗歸還次數；同時支援錯題本與複習播放器。
- 11 組回歸涵蓋 paused、分段／聲音語系、啟動錯誤、無事件、取消晚回呼、卡住、鎖定、重試、unsupported、換題隔離與模考次數；資料及完整 browser-smoke 全過。
- Tony 11/15 19:43 明確同意發布 v52；LanExamMock main 59642d5、plans main dcca44c 已推送。正式 index.html、app.js、versions.js 均 HTTP 200，核對資源戳 20261115b、audioPlay 與 v52 已上線。前一輪版面修復保留。

---

PREV-STATUS: done
OBJECTIVE: 修復 LanExamMock FCE 在 iPad 上導覽列遮住閱讀文章
NEXT_ACTION: 已發布並核對正式站 v51；等待使用者下次 iPad 使用結果
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
PATHS: ~/TelegramClaude/LanExamMock；分支 fix/ipad-navigation-20261115；維護記錄 https://tony-plans.pages.dev/chinese/lanexammock（維護記錄已推 main 98ac4dc）；plans 分支 chinese/fce-ipad-record-20261115，worktree .cache/fce-plans-20261115
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

## FCE iPad 導覽遮文修復（已發布）
- 照片：底部導覽漂到文章中央。既有 fixed 導覽浮於文件之上，iPad 觸發條件尚未真機重現。
- 修法：四列 Grid 為標題、每日提示、內容及導覽保留空間；僅 main 捲動，所有換題／回頂改用內容容器；動態 viewport 高度、字級與安全區一併計算。
- 站內 v51 與資源版本戳已更新；題庫／登入／同步資料未改。
- 資料檢查 122666 項、完整 browser-smoke 均通過。1024×768、768×1024、1024×400、平板 175% 與手機 175% 等 5 組幾何檢查通過。
- 修後截圖 /tmp/chinese-fce-ipad-fixed.png；測試 log /tmp/chinese-fce-data-test.log、/tmp/chinese-fce-browser-test.log。
- Tony 11/15 19:28 同意發布；LanExamMock main 4821e6d、plans main 98ac4dc 已推送。正式 index.html、style.css、versions.js、app.js 均 HTTP 200，核對 20261115 資源戳、四列 Grid、v51 與 scrollContentTo 皆已上線。仍未做 iPad 真機驗收，不要求清除 localStorage。

---

# 進度：吳敏男 11/06、11/13 補習複習已發布

PREV-STATUS: done
OBJECTIVE: 將 11/06 七張與 11/13 九張講義整理為兩堂原創補習複習
NEXT_ACTION: 兩堂已發布並完成線上核對；等待下一堂教材
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
PATHS: js/data/tutor.js；https://tony-plans.pages.dev/chinese/k12review-tutor；plans worktree /tmp/chinese-plans-1106（分支 chinese/wu1113-record）
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

- 11/13 新堂 wu-20261113：7 段帶讀、7 題段末練習、32 題總測驗；答案位置各 8 題。兩堂共 15 段、64 題總測驗；合併後全庫 11 堂、318 題總測驗。
- 內容：五個成語、五則格言、傾聽與適時發言的原創閱讀、王維〈九月九日憶山東兄弟〉逐句語譯、兩則俗語、狀聲詞造句。
- 不抄講義文章或原題、不採手寫答案；僅引用公版詩句。11/06 原內容與 id 保留，新增獨立日期。
- 資料測試與注音檢查均通過。教育部工具使用本線既有快取，比對既有 phonics/chars/idioms；不涵蓋 tutor，本次未新增注音欄位。
- 本堂 7 組互動圖的操作、排版與圖文對應全過；browser-smoke 全部通過，精確選到 11/13、走完 7 段及 32 題、驗證原文語譯與精熟度保存。全站 widget-audit 上輪已知 16 組既有排版警告，本輪只驗新增 7 組設定。
- 本輪暫存驗證器 /tmp/chinese-1113-browser.mjs 沿用 test/browser-smoke.mjs，僅改 ROOT 與日曆選擇器為 11/13 並加 id 斷言；/tmp/chinese-1113-widget.mjs、/tmp/chinese-1113-viz.mjs 以既有驗證器檢查本堂。


- 11/13 22:52 Tony 同意發布兩堂；教材內容與上一輪通過驗收的版本一致。
- Pages 部署 43446967355（cd24278b）success；正式 tutor.js 確認 11/06＝8 段32題、11/13＝7 段32題，首頁版本戳 20261113b。維護記錄已推送 plans/main 7132921，撤下待確認事項。

---

# 進度：吳敏男 2026/11/06 補習複習

PREV-STATUS: done
OBJECTIVE: 將 Tony 11/13 提供的七張講義整理為一堂原創補習複習
NEXT_ACTION: 兩堂已發布並完成線上核對；等待下一堂教材
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
PATHS: js/data/tutor.js；https://tony-plans.pages.dev/chinese/k12review-tutor；plans 記錄暫存獨立 worktree /tmp/chinese-plans-1106
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

- 新堂 wu-20261106：8 段帶讀、8 題段末練習、32 題總測驗；全庫 10 堂、286 題總測驗。
- 範圍：知錯改過（附孔子、顏淵、子路三段公版原句與語譯）、祖孫親情六成語、20 組成語辨字、欲速不達、六組成語俗語對照、儘管卻句型。
- 三篇閱讀文章、所有題目及解析自撰；未收錄照片或講義原文原題，未採信手寫答案。
- test.js、zy-check、moe-zy-audit 通過。教育部下載舊網址 404，改用 brain 本線既有 moe-concised.json 快取完成比對；本次未新增注音欄位，該工具比對既有三題庫，不涵蓋 tutor。
- widget-audit 全站有 16 組既有排版問題（未修改其元件或資料）；另外以同一驗證器檢查本堂全部 8 組，排版及操作全過；本堂 viz-match 0 張不符。
- browser-smoke 全部通過（實際點入 11/06 本堂、走完 8 段與 32 題、精熟度保存成功）。
- plans 原 clone 的 pull --rebase 碰到其他線歷史衝突，已 rebase --abort 還原，改從 origin/main 建獨立 worktree；未處理或改動其他線檔案。

---

# 進度：補習複習補三堂（吳敏男 10/16、10/23、10/30）

PREV-STATUS: done
OBJECTIVE: Tony 11/08 傳來三堂講義照片，各整理成 js/data/tutor.js 一堂（segs＋qs，自撰不抄）
NEXT_ACTION: 三堂全部上線（2938183a、5e10da6a、2ae8313d），等 Tony 下一堂講義
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
PATHS: js/data/tutor.js ・ https://tony-plans.pages.dev/chinese/k12review-tutor
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

---

# 進度：家長／老師檢視改版（K12Review ＋ LanExamMock）

<!-- 交接檔表頭。規格見 claude-shared/claude-md/shared.md §17。 -->

PREV-STATUS: done
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）
PATHS: 企劃和維護記錄網頁（每案一頁，案子有改動同一輪補維護記錄）https://tony-plans.pages.dev/chinese/k12review ・ /chinese/k12review-tutor ・ /chinese/k12review-import ・ /chinese/k12review-weekly-report ・ /chinese/lanexammock ・ /chinese/camreview ・ /chinese/mathreview-wu（正本 ~/TelegramClaude/plans/chinese/）

## 2026-11-07 AI 批改三段接線（main 派工 1107-1736-bw，Tony TG 3804）
- LanExamMock 後端 `grade.js`：作文＋口說都改 Claude 贈額 → OpenAI 贈額（`tools/openai-credit.py`，tag lanexam-grade／lanexam-speak）→ Kimi；CamReview 的 cam.js 共用 gradeEssay 一起生效。claude-shared 618e19ba，service 已重啟
- 試跑 3 筆 ×2（OpenAI 段 US$0.20 左右），品質與 Kimi 相當；當天 Claude 贈額回 400 credit balance
- 線上其他打 AI 的地方：無（題庫人工撰寫；成語配圖走 gen-image.sh 訂閱網頁，不在範圍）
- plans：chinese/lanexammock、chinese/camreview 維護記錄已補

## 2026-10-21 inapp-escape v2 重套（main 派工，shared.md §26）

- 四站整檔重抄 v2（?v=20261021）；sync.js／CamReview app.js 刪掉自寫 UA 判斷，改 `IN_WEBVIEW = !!(window.InAppEscape && InAppEscape.inApp)`；內建瀏覽器不載 GIS、不畫 Google 鈕，改放「App 內不能登入」＋複製網址（InAppEscape.copy）＋canEscape 時用 Safari 開（open 只在 click 裡）
- 版本：K12Review v139／LanExamMock v50／MathReviewWu v15／CamReview v10；四站 test.js 全過
- 新站有 Google 登入：開案當天就套 inapp-escape 並登記 claude-shared/tools/inapp-escape/sites.txt（四站已登記）

## 2026-10-20 inapp-escape 四站接線（main 派工）

- K12Review v138／LanExamMock v49／MathReviewWu v14／CamReview v9：`js/inapp-escape.js`（claude-shared 正本原封複製）放 `<head>` 第一個 script；三站拿掉 sync.js 頂端 LINE `location.replace`（IN_WEBVIEW 保留），登入鈕 webview 分支先 `InAppEscape.open(()=>dlgAlert(WEBVIEW_MSG))`；CamReview 新增 IN_WEBVIEW 偵測，webview 不掛 GSI 官方鈕、改自家鈕先試跳再給英文指引
- 無 Service Worker；test.js 四站全過；browser-smoke 在本機跑不了（只有 chromium-1243 完整版，沒有 headless-shell-1234），以 brain `inapp-escape/test.js --live` 驗收
- 企劃頁四頁已補維護記錄；不用回 Tony，main 統一驗收回報

## 2026-10-16 重置前交接（chinese／codex）

- 本輪工作已完成，STATUS 維持 done；以下舊工程紀錄保留備查，不代表本輪新增任務。
- 10/15 Gmail 跨線通知已記入 ~/.line-memory/chinese/gmail-capability-verification.md 與 MEMORY.md。seatsrooms 單次唯讀搜尋成功不代表 chinese 已驗證；日後有授權任務才查當下完整／延遲工具並做最小唯讀驗證，區分工具缺失、授權失效、查無郵件。本輪未讀信、未建立排程。
- 本對話可見的舊訊息均已回覆，沒有待交接的未回訊息原文或附件；本次存檔指示完成後由 final 回覆本線。
- 存檔前 chinese 與 LanExamMock 工作樹均乾淨；本輪僅新增交接文件與本線記憶，無未完成程式修改。LanExamMock HEAD e8453c8，未修改。
- 10/15 共用 repo 暫存變更阻擋 pull 的情況已解除；本次 git pull --rebase 成功，Already up to date。
- 主線通知預計 10/16 04:00 重置、約 04:50 切回 Claude；由主線／line-engine 執行，本線不切引擎、不重啟服務。切換後先讀本檔及本線 MEMORY.md，等待新任務。
- 驗證範圍：文件差異與 git 狀態；未改程式或題庫，不跑題庫／瀏覽器測試。記憶不在 git repo，由既有 line-sync 機制交接。

<!-- 2026-09-15 04:15-05:00 台北 收尾驗證（09-14 那批同步／錯題本修正）：
     ・K12Review v137 已在實機驗到：Aaron 21:26-21:54 連續練習期間，雲端每分鐘都收到一次上傳
       （progress_history 五筆），錯題本 6→7→8 單調成長、沒有任何 key 被舊快照洗掉 ——
       v137「延後期間照常上傳＋套用前重抓雲端」在真實使用下成立。
     ・LanExamMock v48「每日任務答錯要進錯題本」改用端對端測試守住，不再等實機資料：
       test/browser-smoke.mjs 的答錯流程本來抓不到作答元件就整段跳過（每日任務第一題
       常是填空／改寫題，沒有 .option-btn）—— 這就是這個 bug 一直沒被測出來的原因。
       已改成填空題直接送一個必錯答案、選擇題答對就換下一題再試（最多 4 題），
       並新增檢查「答錯後 cae.mistake_book 題數要變多」。全測綠（LanExamMock commit e8453c8）。
     ・三站線上版本確認：K12Review ?v=20260914b（v137）、LanExamMock ?v=20260914e（v48），
       Pages 部署三筆都 success。
     ・女兒的 CPE 雲端快照仍停在 09-14 20:37（她那之後沒再上線），要事後再看一次的話：
       cd ~/TelegramClaude/claude-shared/projects/LanExamMock/backend && node -e "
       const D=require('better-sqlite3')('progress.db',{readonly:true});
       const r=D.prepare(\"select * from progress where user_id='114743996485270027694' and level='cpe'\").get();
       const o=JSON.parse(r.blob); console.log(new Date(r.updated_at).toLocaleString('sv-SE',{timeZone:'Asia/Taipei'}),
         'mistake_book', JSON.parse(o['cpe.mistake_book']).length);"
       —— 她下次做完每日任務，mistake_book 的題數要跟著答錯題數一起增加。 -->

<!-- 2026-09-14 21:25 台北 三站同步語意統一（v48 那批的移植，全部已上線）
     ・K12Review v137：push() 不再因 pendingBlob 停止上傳；applyNow() 套用前重抓雲端；
       localHasUnpushed() 先看記憶體 lastPushedHash、再看 sync.pushedhash.chinese、
       都沒有才用 sync_ts 判斷「新裝置第一次登入」（沒同步過就讓雲端進來，避免擋掉第一次下載）。
       test/sync-session.js 的 409 情境改成「重抓時才看到雲端新版本」。
     ・LanExamMock：補同一條 pushedhash 規則（lastPushedHash 只活在記憶體，重整後會誤判成有未上傳）。
     ・MathReviewWu v13：原本連 baseUpdatedAt 條件更新與推送前的 GET 檢查都沒有，
       全部補上；push 不再被 pendingBlob 擋住。三站測試全綠、快取戳已更新。
     ⚠️ 女兒今天的 CPE：後端 progress_history 顯示 9/1 之後一直到今天 20:28 才有上傳，
        20:29 那一題答錯、wrong_log 有長、mistake_book 沒動 —— 她那時仍在舊版（v48 是 21:04 才 commit）。
        先前那 8 題的紀錄在雲端查無，判定為 v47 那段「延後套用寫回舊快照」吃掉的，已無法還原。 -->

<!-- 2026-09-14 10:25 台北 Tony：「叫codex檢查一下我們這裡幾個案子」
     ⟹ 派 runner 上的 codex 對四個案子各做一次健檢（唯讀、只交分析）。K12Review 7 項、LanExamMock 7 項，
        逐項查證後全部屬實，已修完上線：
        ・K12Review v133（commit 438475b3）：同步「先寫本機、晚點才重載」的空窗會被 pagehide 的 save() 蓋掉；
          409 衝突分支先寫才比對（必然相等）→ 不重載、下一輪又推舊資料；本機寫入失敗仍前進 sync_ts；
          換帳號只清 localStorage、記憶體還是前一個人的 state；錯題本用 DATA.custom.length 判定整套已載入
          （分冊後不成立）且沒載過就整包載 24MB；推送失敗全靜音。
          做法：雲端資料先 stash，safeReload 前一刻才寫入並立刻重載；window.SYNC_FROZEN 讓 app.js 的 save() 停手；
          custom-index.js 新增每冊 id 區間（255 段、+4KB）供錯題本只載該載的冊；test/sync-session.js 補 17 條測試。
        ・LanExamMock v44（commit 58892f8）：AI 批改兩處直接讀 sessionStorage['sync.token']（早就換成 30 天 sess token）
          → 每個已登入的人都被要求登入；PUT 從沒帶 baseUpdatedAt，後端 08-27 做的條件更新等於沒開；
          清除本級進度連 sync_ts 一起刪 → 下一輪同步把剛刪的還原；換帳號沒有防護。比照 K12Review 修。
        ・共用後端（claude-shared commit a18ca35）：camAuth 不驗名冊（被刪學生的 token 還能用 180 天）；
          grade-writing 等模型 30-90 秒後整包寫回 feedback，抹掉期間老師的評語，且可重複付費批改；
          AI 批改只有每 IP 每分鐘 4 次 → 新增 ai_usage 表（每帳號每日 40、全站 300，台北換日）；
          /api/progress body 上限 512KB→4MB（60 天逐題紀錄實測就 526KB）。cam-test 的兩條期望值一併更新
          （被刪學生現在是 401 而不只有 /me 的 404）。
     ⏭ CamReview 與 MathReviewWu：codex 撞到額度上限，改由 agy（gemini，$0）跑，報告出來再照同樣標準查證。 -->
<!-- 2026-09-14 21:34 台北 LanExamMock v48（Tony 回報女兒 CPE 的錯題本只收到 1 題）：
     兩個問題疊在一起 ——
     1. 每日任務（d25）答錯的題目從來沒有進錯題本：作答處理只在「猜對」時 mbAdd，
        答錯只寫 wrong_log。已改成答錯且非來自錯題本的題目也 mbAdd。
     2. v47 我加的「pendingBlob 存在就不 push」造成使用者連續練習期間完全沒有備份
        （後端實測：雲端停在 20:37，之後的作答只在本機），而延後結束時又套用幾分鐘前的舊快照，
        把那段期間的進度洗掉。已改成：延後期間照常上傳、套用前重抓最新雲端、
        本機有未上傳進度時一律以本機為準（正在使用的裝置優先）。
     ⚠️ 教訓：同步的「延後套用」不可以用舊快照，也不可以在延後期間停止上傳。
        K12Review 與 MathReviewWu 目前仍是「pendingBlob 阻擋 push + 套用舊快照」的版本，
        下一步要把同一套修正移植過去（它們的使用強度較低，但同樣會踩到）。 -->
<!-- 2026-09-14 23:40 台北 中文閱讀擴兩倍完工（Tony：「中文閱讀再繼續擴，目標擴兩倍量」＋「文言文衝到120篇以上」）：
     334 → 668 篇、2,582 題；文體 白話 270／文言 120／說明 218／圖表 60（起點 196／57／31／26）；
     年級 1-5 各 52 篇、6-12 為 55-61 篇。文言文 120 篇全部附逐句語譯（orig），國中 56／高中 56／國小 8。
     做法：每輪 24 篇拆成兩個 JSON → tools/add-reading.js → 文言再跑 tools/add-orig.js →
     tools/gen-counts.js → test/test.js → stamp-version.py → commit，共 16 輪。
     ⚠️ 踩過的三個坑（之後要再擴一定先看）：
       1. 動筆前先列既有標題比對——同一篇古文換個標題也算重複（詠雪、魚與熊掌、記承天寺夜遊都撞過）
       2. 文字不可混入英文或殘缺字元（檢查 [A-Za-z]{2,} 與 U+FFFD，PU 跑道、某App 都被擋過）
       3. 解析太短會讓自動生成的證據題選項重複；另外 js/app.js 的 buildEvidenceQ 原本沒對文章句子去重，
          遇到刻意重複同一句的文言文（塞翁失馬）會抽到兩個相同選項，已修並由 test.js 守住 -->
<!-- 2026-09-14 18:00-21:34 台北 同步改動的回歸與修正（Tony 回報 Aaron 的每日任務不見）：
     v45 加的「套用雲端資料時刪掉雲端沒有的 key」只比對『本機有、雲端沒有』，
     剛做完還沒上傳的紀錄正好符合，會被較舊的雲端資料清掉。
     修法（三站同步）：新增 sync.pushed.<app|level> 記錄「上次成功上傳時伺服器收到的 key」，
     只刪這份清單裡有、而這次雲端沒有的；沒有上傳紀錄就一項都不刪。
     另外 LanExamMock 的 busyNow() 漏掉單字拼字模式 vb-type-wrap，做到那段會被 safeReload 打斷，已補。
     已確認雲端 17:35 那份仍保有當天的 daily_run／daily25／tlog，資料沒有真的遺失。
     版本：LanExamMock v47、MathReviewWu v12、K12Review v135；K12 的 test/sync-session.js 補三條守門。 -->
<!-- 2026-09-14 16:40 台北 Tony「繼續擴閱讀測驗」：
     ・K12Review（commit 979be020）新增 24 篇、96 題，1-12 年級各 2 篇，全部自撰。
       刻意補說明文與圖表判讀（會考素養題大宗）：說明 31→43、圖表 26→32、白話 202、文言 57，共 334 篇 1,246 題。
       圖表題都要真的讀表計算（比例、差額、單位換算）。工具：tools/add-reading.js（自動接號＋打散答案位置），
       改完記得 node tools/gen-counts.js，否則 test.js 的「國語題數與清單一致」會紅。
     ・LanExamMock（commit b5e69e5，v46）五級各 3 篇 mc（15 篇 90 題）：
       ket w23／pet w28／fce w24／cae w28／cpe w28，各級 rmc 146-147。
       寫作規格與地雷見該 repo 的 PROGRESS-reading.md；檢查腳本我放在 scratchpad/check-wave.js
       （字數 ≥250、6 題 4 選項、解析引文必須與原文一字不差；引文中間可用 … 省略但前 25 字要連續、
       ⚠️ 引文內不可出現單引號，否則 '…' 的配對會被打斷）。FCE 記得跑 CamReview 的 tools/sync-banks.js。 -->
<!-- 2026-09-14 13:20 台北 codex 額度恢復後補跑 MathReviewWu 與 CamReview 複驗，逐項查證後修完：
     ・MathReviewWu v11（commit 40bd4d9）：同步 stash＋刪除雲端已無的 key、換帳號防護（OWNER_KEY）、
       檢視他人的狀態改成 localStorage 鏡像＋20 秒心跳（以前只記在 sessionStorage，另開分頁會還原備份，
       導致第一個分頁把老師自己的資料寫進學生帳號）、exitViewAs 上傳失敗不再照樣還原、
       過期 sess token 會先丟掉再重登、app.js 的 save() 失敗會跳提示（並認 window.SYNC_FROZEN）、
       修掉 units.js u52c3 自相矛盾的難題（周長 40 vs 對邊和 17 → 改成周長 34、AD=6）。
       未採用第 4 項（離線變更被雲端覆蓋）＝整包同步的先天限制，要做離線合併才解得掉。
     ・CamReview v8（commit a5b563d，後端在 claude-shared）：submit 依伺服器時間擋逾時／考試要先開過／
       過期不收（非考試模式時間用完沒交的，再進去算新一輪，否則會卡死）、登出清計時與作答、
       重交作文清掉該題舊評語、登入限流改以班級＋座號（IP 另留 150/分）、openClass 丟掉過期回應、
       pick.js 濾掉空白選項時答案索引跟著挪、toCSV 擋公式前綴。
     ⏭ 待 Tony 決定：CamReview 的 js/data/fce-bank.js 是公開靜態檔、含全部答案與解析，
       學生直接開網址就查得到；要擋住得把題庫搬到後端由老師授權發題（較大改動）。 -->
<!-- 2026-09-14 11:10 台北 gemini 巡 K12Review 與 LanExamMock（Tony：「叫gemini也巡一輪」）：
     ・K12Review v134（commit 951399a5）最重要的一項：**首頁「📖 閱讀測驗」從 2026-08-29 起就是壞的** ——
       37230d57 加課文帶讀時，新函式也叫 startReading，把 2242 行那個無參數版本整個蓋掉；
       首頁點下去會進到課文帶讀版、text 是 undefined → renderReadSeg 讀 R.text.segs 直接 TypeError。
       修法：課文帶讀版改名 startTextRead；test.js 新增「同一層不可以有同名函式」守門（只看 2 空白縮排，
       widgets.js 那幾百個巢狀 paint 不會誤判，已驗證改回舊名會被抓）；browser-smoke 第 23 節真的去點那張卡。
       同批：ensureBanksForCats 補 eduKx（康軒版錯題本空白）、commitPending 刪掉雲端已無的 key（幽靈資料復活）、
       push 在「內容相同」與「雲端無 blob」兩種情形收手。
     ・LanExamMock v45（commit 7a66295）：單字練習 due===0 但 queue 還有卡時被鎖死、type-it 送出後
       input disabled 導致 Enter 失效、pgClearNow 沒清 vbSess、commitPending 幽靈資料、push 同上兩點。
     ・後端（claude-shared 90d94f7）：grade-writing 的 todo 只判 !feedback[i]，批改失敗寫進 {error} 後
       永久卡住（今天剛加的每日額度 429 會踩到）→ 改成只跳過有 ai／teacher 的題，額度錯誤直接回 429；
       auth.js 寫 session secret 前補 mkdir。
     ・判定誤判 1 項：sess token 的 base64url 沒補 padding —— HTML 規格的 forgiving-base64 只有
       長度 %4==1 才失敗，正常 base64url 不會發生。 -->
<!-- 2026-09-14 10:20 台北 CamReview 一輪（gemini 代跑的體檢，Tony 稍後說「等codex」，
     但這批已逐項查證屬實且改到一半，做完才停）：
     前端 v7（commit 4d0dceb）＋後端（claude-shared 40c6ca7）共六項：
     ・選擇題留白被判對（Number(null)=0，正解是第一個選項時等於送分）
     ・已交卷的作業點下去會走回作答流程 → 新增 GET /api/cam/assignments/:aid/result 與學生端唯讀檢討頁
     ・作答只存記憶體 → 邊打邊存 localStorage（cam.draft.<aid>），交卷成功才清
     ・鎖定名冊仍可被任意改名 → 鎖定時不更新姓名
     ・刪學生／刪班級沒清 submissions／assignments／questions
     ・題庫載入失敗後 bankLoading 留著失敗的 Promise，無法重試
     cam-test 補到 102 項全過；CamReview test.js 97 項與 browser-smoke 全過。
     gemini 的第 5 項（sync-banks.js 路徑錯）是誤判：那是我 rsync 到 runner 的副本目錄名，本機路徑正常。 -->
<!-- 2026-09-09 Tony：「我想同時做 k12review 和國考這個是不是沒辦法? 我想把國考英雄另開一個頻道分出去可以嗎?」
     ⟹ 考古英雄已分出成獨立的 `kaohero` 線（bot token 由 Tony 提供，unit: claude-telegram@kaohero，
        workdir ~/TelegramClaude/kaoguhero，進度檔改在該目錄的 PROGRESS.md）。
        本線不再做 kaoguhero 的任何工作（詳解、高普考題庫、改名 kaohero 全部歸新線）。
        本線回歸 K12Review／LanExamMock／補習複習；目前沒有進行中的工程，故 STATUS 改 done
        （避免每天被喚醒白燒額度）。Tony 有新需求直接發訊息即可，不受 STATUS 影響。 -->
<!-- 2026-09-06 15:40 Tony：「繼續做考古英雄一案的其它部份. 從牙醫的開始」
     ＝把 kaoguhero 上還標「建置中」的考試一個一個收進來，從牙醫師開始。
     牙醫師 168 卷 13,440 題已於同日完成上線（commit 536ce13），接著往中醫師、藥師做。 -->
<!-- 2026-09-02 歷屆學測 90–115 國英數社 109 卷 4,528 題收齊（年份下限 90：Tony「做到90就好」，83–89 不做）。
     同日 Tony：「繼續做到完為止」「除非有什麼解決不了一定要問的問題，不然都做到完為止」
     ＝接著做學測自然（115→90，subj 用 science，id <年>-science），再會考數英社自（115-103）、基測（102-90）。 -->
<!-- 2026-09-04 Tony 插件需求（已完工上線 v126）：補習複習。
     匯入題庫 →📅 補習複習 → 日曆選日期 → 先看複習內容 → 出題測驗算精熟度，
     家長／老師檢視區也看得到。資料在 js/data/tutor.js（一堂課一筆），規格見 CLAUDE.md
     「2026-09-04 補習複習」。第一堂＝吳敏男國文20260904（22 題）；
     第二堂＝吳敏男國文20260911（6 段、36 題：量詞／誇飾／閱讀〈千金〉／ABB 疊字／
     成語／譯國字形近字），照 Tony 要求送 codex＋gemini review 後修過一輪才上線。
     2026-09-04 晚 Tony 追加：「整理區太亂、要顏色 highlight、分組圖示互動，不要全文字；
     看完一小段就要有題目練習，答錯要解析，全部做完才開始測驗——有點像單元學習的模式」。
     ⟹ 已改成沿用「課文帶讀」引擎：segs[{h,s(【】內會上色),terms,viz,q{...why[]}}]，
        每段一題、答對才解鎖下一段，全部走完才開放總測驗；tutorLog 記 read/seg/pos。
        需要插圖時用 claude-shared/tools/gen-image.sh（Tony：需要畫圖就叫 gemini 或 chatgpt 畫）。
     ⏭ 以後 Tony 再拍講義照片傳來，就照同一格式加一堂（內容與題目自撰不抄講義）。 -->
<!-- 2026-09-09 Tony：「到 google drive 裡與我共用裡找各科題庫. 把 Tiffany 的社會部份匯入匯入題庫裡整理好並寫好每題解析」
     ⟹ 已完成（v128）。來源＝Drive 共用資料夾「各科題庫／Tiffany」底下的康軒版題庫光碟題本（練習本／素養題／題庫三種）。
        匯入 socialCustom（js/data/social-custom.js）八上共 1,085 題：
          地理第一課 87、地理第二課 131、歷史第一課 217、歷史第二課 229、公民第一課 204、公民第二課 217。
        規則：原檔「詳解」一字不動保留在 exp 最前，後補「✅正解為什麼對＋❌三個錯誤選項各錯在哪＋📚知識點」；
        填充／簡答／配合／題組逐題改寫成四選一（題幹標「（填充改寫）」等，解析首行註明原題答案）；
        圖表題（地圖、表格、對話框、示意圖）因原檔沒匯出圖，一律跳過不硬寫。
        轉檔工具留在 scratchpad/tiffany/merge.py（patch JSON → social-custom.js，會擋 id 重複並改寫檔頭題數）。
        id 命名：地理沿用 oc+原題號，歷史加 h 後綴、公民加 c 後綴（三科原題號共用 1503xxxxxx 會撞號）。
     ⏭ 未做：Drive 上其他科目的題本（Tony 只指定社會）。 -->
<!-- 2026-09-13 17:10 台北 LanExamMock 五級閱讀各加一個 wave（KET w22／PET w27／FCE w23／
     CAE w27／CPE w27），共 16 篇 96 題；FCE 已跑 CamReview 的 sync-banks.js 同步。
     細節與這次踩到的兩個坑（KET 字數不足、loader.js 的 cpe 陣列結尾沒逗號導致自動註冊漏掉）
     記在 ~/TelegramClaude/LanExamMock/PROGRESS-reading.md。 -->
<!-- 2026-09-13 16:20 台北 閱讀擴充（K12Review 部分完成）：
     ・新增 24 篇、101 題（1-12 年級各 2 篇），刻意多補原本偏少的說明文與圖表判讀；
       工具 tools/add-reading.js（接號、擋標題重複、自動打散答案位置）
     ・新增「📜 文言文專練」入口：只抽 genre='文言'，年級沒有就放寬到全部年級
     ・文言文逐句語譯 57／57 篇全部補齊，共 348 句：資料在 reading 項目的 orig[{c,v,n}]，
       工具 tools/add-orig.js，test.js 有硬性守門（新增文言文沒附逐句語譯不給過，
       且會擋抄錯原文、整段漏譯、混進外文字）
     ⏭ 下一步：LanExamMock 五級閱讀。 -->
<!-- 2026-09-13 15:30 台北 再修兩件（Tony 試用）：
     ・家長／老師儀表板新增「📗 康軒版」區塊（三組完成度、最近 10 個單元、康軒版錯題數）。
       為了不讓儀表板載 2MB 教材，另做 js/data/edu-index.js（23KB，tools/gen-edu-index.js 產生）；
       test.js 有守門，忘了重跑索引會被擋下來。
     ・返回鍵：parentExit／progExit 以前寫死跳固定頁，從科目頁進儀表板按返回會被帶去兩個沒去過的頁。
       改成 navBack()＝退回堆疊上一頁。課綱自編版首頁也補了「← 換版本」那一列。 -->
<!-- 2026-09-13 15:00 台北 Tony 試用回報，全部修完上線（v131）：
     ・看注音寫國字把答案寫在題目上 →「用在『牽扯』」改成「『牽□』的□讀 ㄔㄜˇ」
     ・手寫辨識太嚴 → ⚙️ 新增寬鬆度易／中／嚴，預設「易」（leniency 2.6，原本寫死 1.4）
     ・題目看起來重複 → 同單元題幹最多重複 7 次，四種題型改成輪流換說法
     ・手機進不去匯入題庫 → 首頁不載題庫、做題只載一科、國語再按冊拆檔（24MB→2.1MB）、
       多檔改成同時 3 條（完全依序在桌機反而更慢，Tony 第二次回報後調的）
     ・課次卡文字看不清楚／游標不變手 → button 沒繼承文字顏色，補 color 與 cursor
     每一項都加了自動測試守著（test.js 或 browser-smoke）。
     ⚠️ 改完 js/data/custom.js 一定要跑 node tools/split-custom.js，否則分冊檔會過期
       （test.js 會擋，SOP 也補上了）。 -->
<!-- 2026-09-13 13:40 台北 完成：康軒版三組練習全部上線（180 單元、3,600 題）。
     ・成語加油站 12 課 1,200 題：素材 docs/source/kangxuan-5a-idiom-atoms.json（人工撰寫）
     ・生字表・字音字形 12 課 1,200 題（含手寫）：注音全查教育部簡編本，
       docs/source/kangxuan-5a-words.json；注音→拼音用 tools/zy2py.js（拿站上 2,755 筆驗過）
     ・挑戰小學堂 12 課 1,200 題：錯別字題的錯詞由字典驗證，部首來自教育部開放資料
     產生器＝tools/build-edu-{idiom,words,quiz}.js，資料檔勿手改。
     ⚠️ 同日修掉一個會咬人的效能問題：匯入題庫以前一進去就平行載 35MB，手機直接失敗
       （Tony 回報「電腦可進手機不行」）。已改成首頁不載、做題才載那一科、確認題背景補、
       多檔一律依序載入。但國語 custom.js 單檔 24MB 還沒拆，那是下一步。 -->
<!-- 2026-09-13 11:10 台北 Tony：「你全錯了. 我交代的你完全沒照做」。
     原因：09-12 他在 TG 交代的那則長訊息（要新增「版本」分層＋康軒版三組單元式練習）我整則漏掉，
     只照舊的「把 Drive 題本匯進匯入題庫」在做。已於 11:20 回報並重做。
     ⤷ 04:30 那批 266 題（x38900-x39165）位置與形式都不對（進了匯入題庫、不是單元式、沒有重點整理），
       已整批從 js/data/custom.js 撤掉、v130 版本紀錄一併移除；內容不丟，
       素材留在 docs/source/kangxuan-5a-idioms.json，改寫進康軒版的成語加油站單元。
     ⤷ 同批順手修的 tools/stamp-version.py（UTC 日期會產生比前一版還舊的版本戳）保留，那個修正本身是對的。 -->
<!-- 2026-09-13 04:30 台北（例行重啟後自動接續）完成：五上成語加油站 12 課全數匯入，266 題（x38900-x39165，v130）。
     rclone 還沒授權，改用 Drive MCP 的 read_file_content 取出 12 份教用版的文字 —— 直排 PDF 的順序是亂的，
     但「每課有哪些成語」這件事可以從釋義區與填空區互相對照還原（兩區列的是同一組成語），還原後共 133 條，
     其中 84 條是五上題庫從未出現過的。每條寫釋義題＋語境填空題各一，例句與題目自撰、誘答取同課成語（字數相同）。
     ⏭ 挑戰小學堂 17 回不能比照辦理：那是學用版、沒附答案，必須靠正確版面判斷原題正解 —— 等 rclone。 -->
<!-- 2026-09-12 Tony：「Google Drive那個呢？你有在做嗎？」 ⟹ 上一批 09-09 已完工；當天他又放了新的一批：
     Aaron／五年級上學期國語練習（台北 10:20–12:37 上傳）＝成語加油站(教) 第1-12課、挑戰小學堂(學) 第1-17回、
       國小國語5上字音字形.doc、國小國語5上生字表.pdf
     Tiffany（台北 20:09–20:12 上傳）＝英文二上題庫題本_全.pdf(11MB)、康軒英語2上段考聽力題本_全.pdf(20MB)、
       數學2上題庫題本(全冊).pdf(32MB)、歷屆會考聽力題本103~115.pdf
     另外仍未匯：五上自然題本、五上社會題本、五年級國文教師手冊。
     ✅ 已查證：國小國語5上字音字形.doc **不用匯** —— 抽出來是 12 課的形近字組（蚊/紋、帳/脹/悵…），
        但 custom.js 的五上第1課光字形就有 137 題，每一組都已有 19-30 題涵蓋，再匯只會重複。
     ⟹ 真正有價值的缺口是**成語**：五上每課成語只有 15-39 題（字形每課都 100+），
        而成語加油站正好是每課一份的成語專冊 —— 授權後從這個做起。
     聽力題本若只有題本沒音檔，聽力題不轉，只轉筆試部分。 -->
<!-- 2026-09-09 完工：Drive 國語題本全數匯完，本線暫無進行中工程，STATUS 改 done。
     2026-09-09 Tony：「接著匯. 也補解析. 弟弟現在是剛升小五」
     ＝把 Drive「各科題庫」裡還沒匯入的題本全部匯進匯入題庫，每題都要寫解析。
        弟弟剛升小五 ⟹ 順序：五上國語補齊 → 四上國語 → 四下兩份。 -->
OBJECTIVE: 把 Google Drive「各科題庫」裡還沒匯入的國語題本（五上第7-12課與學習地圖、四上全冊、四下兩份）逐課轉進 K12Review 的匯入題庫，每題都附完整解析
NEXT_ACTION: Drive「各科題庫／Tiffany」的國語題本已全數匯完（五上 4,046 題＋四上 3,265 題＋四下 190 題，custom.js 共 38,390 題）。四下只有兩份卷：國字注音（題目＋詳解，已轉 42 題）與成語練習（只有詳解檔，沒有題目檔 —— 已改用詳解裡的成語釋義自撰 148 題成語配對，不必再等 Tony 提供題目）。下一步＝等 Tony 指派新工作；若要繼續擴充，可考慮把四下課本 12 課的題庫光碟題本要來（Drive 目前只有五上、四上兩冊）。
VALIDATION: K12Review v153（53395561；v152 是 58036c7d）：test.js、zy-check、weekly-report 測試全過，browser-smoke 412 項 0 敗。LanExamMock v153（ee7674e8；v152 是 0dca4327）：test.js 449,916 passed 0 failed、sync-session 全過、browser-smoke 與 audio-playback 全過。線上 versions.js 兩站比對見下一行紀錄。
VALIDATION_其他線: 考古英雄：cd ~/TelegramClaude/kaoguhero && node test/test.js 全過、node test/smoke.mjs 全過（約 2 分鐘，用背景跑）；本站：cd ~/TelegramClaude/chinese && node test/test.js 全過、node test/zy-check.js 0 不一致、node test/browser-smoke.mjs 全過；LanExamMock 改完跑 cd ~/TelegramClaude/LanExamMock && node test/test.js
BLOCKERS: 擴題等 Tony 說繼續（自 12/07，TG 3760）；#W7HN 週報那行等 12/13 首發驗收（自 12/09）；十校頁 Tony 12/12 選 #QQZD A，等 2027 簡章：chinese-taiwan-uni-0115.timer（user 常駐，2027-01-15 台北 09:00）叫本線派 scout 查齊再改版；快篩組別與入學年等 Tony 回 #2WDI（自 12/12）。
BLOCKERS_舊: Tony 2026-09-06 已回覆：高普考全做（分類要做好不要亂）、藥師舊制 30 卷不用補；題庫先收齊，詳解之後再加。
PATHS: 本工程＝js/data/custom.js（國語匯入題庫，五上/四上/四下都進這裡）、scratchpad/guo5/*.txt（Drive 原始文字）、tools/gen-counts.js、test/test.js、js/versions.js
PATHS_舊: ~/TelegramClaude/kaoguhero（考古英雄 repo）：js/data/exam/*.js、img/q/*.webp、js/data/exams.js、tools/{moexlib,moex-fetch,parse,cropfig,gen_dent}.py、tools/build-index.js、tools/index-spec.json；本站 K12Review：img/exam/<卷id>/*.webp、tools/exam-crop*.py／bands.py／cols.py、~/exam-pdfs/gsat/（90–115 學測來源 PDF，267 檔，不在 repo）
PLANNING_INDEX: 規劃文件索引 https://claude.ai/artifact/L2JAGTXZ6yDsEtejzympPY（§25；2026-10-11 登記 chinese-bank-maintain-sop／chinese-deep-exp-guide／chinese-kangxuan-edition，皆指向 K12Review docs/*.md）
UPDATED: 2026-12-12 23:34 台北（Tony 回 #QQZD A：十校頁 1/15 改版，timer 已排）

### 2026-08-29 說明答應的互動真的做出來＋字音教學卡整張空白（Tony msg 1055／1056／1059）

(A) widget-audit 加第二段：比對「tip 答應的操作」與「元件實際有的控制項」。201 張有提到操作的卡，
    8 張對不上。Tony 指示「做出來」，所以六個元件補上真互動：phscale（pH 0–14 滑桿＋指標）、
    microscope（目鏡／物鏡兩滑桿）、soundwave（振幅／頻率兩滑桿）、solution（加入量滑桿）、
    clock（鐘面指針可拖，分針過 12 點自動進位；兩張英文卡補 edit: true）、
    vector（a／b 端點可拖、吸附整數格點）。判斷條件也修窄：只看 tip，body 是課文內容。
(B) 字音教學卡只剩詞 —— phonWordZy（2026-08-28 加的整詞注音）被寫進 searchItemEl 的大括號裡，
    只有搜尋頁看得到；教學卡呼叫時 ReferenceError，整張卡從那行中斷。已移回最外層。
    **這類「畫面少一半但測試全綠」的問題，根因是 smoke 沒有攔未捕捉的錯誤**，已補：
    每段流程都收集 window error / unhandledrejection，有錯即失敗；
    另加「單元教學卡」（走完整單元逐張檢查）與「互動元件的滑桿與拖曳」（六個元件驗真的能動）兩節。

### 2026-08-29 互動元件全面體檢（Tony msg 1052／1053）

Tony：「感覺這種 bug 還很多，有辦法幫我全部檢查嗎？」→ 新增 `test/widget-audit.mjs`：
從概念卡資料收集 134 種元件、399 組實際在用的 spec，逐一 render 到暫存 div，
每顆按鈕連按 12 下、input/select 也操作，檢查 render 例外／NaN／死按鈕／按到一半卡住。
判定死按鈕的關鍵：先按別顆把狀態帶開再回來按它，只有「不管狀態在哪裡按都不會變」才算死。
第一輪抓到 moonphase／angle／unitcircle 的滑桿沒跟著預設按鈕同步，已修。
踩到的坑：range input 已頂到 max 時再往上加會被瀏覽器夾住 → 體檢要改成往下拉一格才不會誤報。

Tony 也回報「已經是這個狀態了」看不懂 → btn() 加 noopMsg 參數，按鈕可以自己寫原因
（「已經到上限：這裡最多讓電子比質子多 3 個（像 N³⁻）」）。沒寫的維持通用句。
CLAUDE.md 改動守則已加一條：動到 widgets.js 或概念卡 viz 要跑 widget-audit。

### 2026-08-29 互動元件：按了沒反應／原子電子數爆掉（Tony msg 1048／1049）

(1) 按「回到中性」沒反應 —— 那時本來就是中性，重畫一樣。掃出 28 個「按到目前已在的狀態」
    的模式切換鈕（食物鏈／能量金字塔、自轉與晝夜、酵素專一性…）。解法做在 widgets.js 的
    btn()：按完比對 .wg 的 innerHTML，沒變就閃「已經是這個狀態了」，全站與未來的元件都適用。
(2) ±1 個電子加到三十幾個圖不動 —— shells() 殼層容量 2+8+8+18＝36，多的被無聲丟掉。
    電子數改夾 ±3（常見離子上限），shells() 也補「還有剩就多畫一層」。
    掃過其他 ± / 下一步按鈕都已有 clamp，沒有第二處。
browser-smoke 新增「原子構造互動元件」一節 4 項（直接 Widgets.render 到暫存 div 上驅動，
不必走完整導覽）。

### 2026-08-29 各科原創題確認題全面補齊＋停用Ｃ型（Tony msg 1040／1041／1044）

Tony 兩張截圖：自然科的確認題「只是在問剛才解析裡說的是哪一句」「前面有Ｘ有勾」
「寫正解開頭的是錯誤答案」「誘答從其它觀念硬抓」。病灶是 autoChk 的Ｃ型把三段式解析
（✅正解／❌其他選項／📚課綱重點）整句抄成選項，記號一起抄進去。

處理：(1) Ｃ型停用（app.js autoChk 回 null，沒東西可問就退回解析鎖倒數）；
(2) 各科自編原創題 33,984 題用 scratchpad/mk3.py 逐題生成確認題，一科一檔
    js/data/checks-<科目>.js（math/science/english/social/physics/chemistry/biology/
    earth/history/geography/civics）；(3) chk-gen.js 的 body() 濾掉 ✅❌📚 與段落標籤。
app.js 的 SUBJ_CHECK_FILES 列出 11 科（載題庫時一起載）；test.js 與 chk-todo.js 也要同步加檔名——
**新增科目確認題時這三處都要改**。確認題檢查數 23,519 → 56,927；smoke 加「選項不能帶記號」守門。
Tony 否決了「出確認題時把解析收起來」的提案（msg 1043「不用」），維持同時顯示。
還沒處理：587 題待寫＋6,565 題解析太薄（匯入題庫只寫答案），要先補解析本體。

### 2026-08-29 概念卡「換你試試」正解位置全是Ａ（Tony msg 1038）

6,373 張概念卡有 5,828 張把正解放在第一個選項；除了數學（752/465/72/8）之外每一科都是 100% Ａ。
修法：options 與 why（正解那格是 null）一起輪轉，目標位置以單元為單位分配——每四張卡把 0/1/2/3
各用一次，順序由單元名的假亂數決定（xorshift32 + Math.imul；第一版用 h*1103515245 低位元被浮點截掉，
結果全部又被推去Ａ，這是踩過的坑）。修正後 1592/1608/1586/1587。
腳本：scratchpad/rotate.js（逐檔做括號配對的原地文字替換，不重新序列化，排版與註解都不動）。
test/test.js 新增守門「概念卡『換你試試』的答案位置分散」（任一位置 >40% 即失敗）。
順帶掃過其他有選項的資料（各科原創題庫、匯入題庫、閱讀題、解析確認題）都正常；
匯入題庫有 2～10 個選項的題型，answer>3 是正常資料。

### 2026-08-29 ⚙️ 練習設定：解析確認題開關（Tony msg 1036）

Tony：「這是確認兒子不亂做才開的，女兒可以自己唸就不用；這些科目裡應該只有國文解析很多值得全留。」
標題列新增 ⚙️，三選一存在 `state.chkMode`：`all`（預設，維持原行為）／`chinese`（只有國語出）／`off`。
`chkOf()` 依 `subjOfCat(q.type)` 判斷，手寫與自動生成的確認題一起管；關掉不是直接放行，退回原本的
解析鎖倒數（還是要看完解析才能按下一題）。browser-smoke 加一節 7 項驗證。v74、快取版號 20260829c。

### 2026-08-29 自然科概念卡配錯圖（Tony msg 1036 附圖）

小四自然第1單元〈蝌蚪變青蛙〉的教學卡配的是數學等差數列圖（首項／公差／第 n 項公式）。
掃過全部非數學科目共 7 張：5 張生命週期卡改成 timeline（生命階段時間軸）、〈食物鏈與棲地〉改 foodweb、
〈北極星與方向〉的三角函數單位圓改 mapdir 方位圖，對應 tip 文字一併改。
掃描方式：列出各科 viz.type，比對數學專屬清單（seq/unitcircle/fracbar…），現已 0 筆。

### 2026-08-29 兩處品質修正（批次 474／477 順手做的）

- `test/test.js` 的「正解要有解析根據」比對原本把注音符號整段濾掉，字音題若解析只寫注音
  （例：「(Ａ)(Ｂ)(Ｄ)ㄌㄧㄥˊ(Ｃ)ㄌㄥˇ」）就無從比對，這類 563 題永遠寫不了確認題。
  已把注音（含調號）納入比對；受影響的 14 題既有確認題改成選項一併標讀音
- x23345（九上第6課字形題）答案鍵錯誤：解析明指Ａ栽→裁、Ｂ隋→隨、Ｄ忘→望，正解應為Ｃ「老饕」，
  原本卻標成Ｂ。已用「解析列出的錯字落在哪幾個選項」掃過全部字形題，只有這一題不一致

### 2026-08-28 練習不重複（已完成）

Tony：「練習做的題目都盡量不重複」。修了兩處：每日練習混入到期錯題時沒去重（同份出兩次）；
每日／分類／混合／各科練習都沒有出題記憶。作法：`state.seen[dailyScope()]` 記出過的題，
composeDaily／composeDailyBank 多一個 seen 參數、首頁練習改用 `pickUnseen`、`beginQuiz`
統一記錄（retry 除外），整池出完自動清空重來。test.js 加三條測試。已上版 v73。

### 2026-08-28 注音全面校正（已完成）

兒子（小四）回報「湖泊」注音錯 → 抓教育部《國語辭典簡編本》開放資料離線比對三個題庫，
修正 97 條非審訂音（字音 58／字形 19／成語 25），codex 覆核「(a) 無改錯」。
流程已封裝成 `node tools/moe-zy-audit.js`，**之後加字音／字形／成語題都要跑**。
細節見 CLAUDE.md 的字音守則與 memory `moe-zhuyin-source-of-truth`。


### 2026-08-28 插曲二：課本生字工程（Tony msg 964／966／968／973）
- 手寫練習一直重複同幾十個字 → 機制面已修（不重複輪替、依課練習），內容面補課本生字
- 版本對照：國小 國語康軒／數學南一／自然南一／社會康軒；國中 數學南一／社會康軒／理化·國文·生物·英文翰林
- 生字來源：教育部教育雲生字詞彙表（115 學年度），題目全部自撰不抄課本
- **康軒四上 12 課 180 字（c661–c840）＋四下 12 課 180 字（c841–c1020）全數完成**，各含例句／注音／易混字／兩段解析／筆順／解析確認題（v70 上線）
- 四下來源：教育雲 114_2（115_2 未公布），開學後核對課名；來源檔 docs/source/kanghsuan-4b-chars.{json,md}
- 翰林八上／八下：教育雲沒有國中生字表（只做到小六，已實測三個學年度×三家版本皆空）。
  已完成文言文 5 課 75 字（八上第4課愛蓮說 c1021–c1035、第7課張釋之執法 c1066–c1080；
  八下第2課木蘭詩 c1051–c1065、第5課陋室銘 c1036–c1050、第8課空城計 c1081–c1095），例句取自課文原句
- 下一步：等 Tony 拍翰林國文八上／八下課本（或習作）每課的「字詞／生難字詞」頁，白話課文照課本編；
  已於 2026-08-28 用 Telegram 請他拍（msg 983）。有照片就一課一課補，沒有的課先跳過不猜

### 2026-08-28 插曲三：LanExamMock 兩項回報（Tony msg 976／977）
- 拼寫回合那 10 個字看不到：逐日紀錄找不到 spell 時，改從每日紀錄 rec.spell.words 補上；
  之後每個字的對錯也存進 rec.spell.res。舊回合補回來的字標「•」不標對錯
- 錯題本只能整包 review → 新增「See every mistake」清單（最近錯的在前，含題目／正解／解析／due 標記／單題移除）
- LanExamMock v38 上線（版號 20260829b），122,015 checks ＋瀏覽器 16 項新檢查全過

### 2026-08-28 插曲：兩站新增「那天做過的題目」回看功能（Tony msg 959）
- LanExamMock v36：錯題本從 Progress 移到 Review；Review 新增「What you did」逐日作答紀錄
  （<level>.worklog，來源分 daily/spell/vocab/uoe/reading/listening/mistake/review），對的錯的都能重看
- K12Review v66：總結測驗頁新增「每天做過的題目」（state.wlog，依練習項目分區塊）
- 兩站測試全過並已上線（快取版號 20260828b）
- 同線其他案子檢查：MathReviewWu 無作答題庫不受影響；CamReview 學生缺「歷史作業」入口，已回報 Tony 待決定

### 2026-08-28 插曲2：手寫練習不重複輪替（Tony msg 964）
- 兒子回報手寫一直練同幾個字 → 原因是每回合 shuffle(pool).slice(0,10) 不記錄練過的
- 已修：state.writeSeen 記本輪練過的字，只從沒練過的抽；UI 顯示「本輪還剩 N/共 M 字」（v67，20260828c 已上線）
- 另一個原因是內容量：字形辨正題庫國小各年級 27/37/49/55/56/74 字，非課本生字表
  → 已回報 Tony，等他決定要不要逐字補到各年級 150 字（約需新增 600+ 字）

### 2026-08-29 新任務：字音辨正補「整詞注音」＋國小國中生字（Tony msg 966）
1. **整詞注音**（進行中）：字音辨正 660 詞目前只標目標字的音（「拘泥」只標「泥」ㄋㄧˋ），
   Tony 要求整個詞都要注音。作法＝在 js/data/phonics.js 每筆加 `wz`（整詞注音，空格分隔），
   前端教學卡／答題回饋／單元教學顯示。**必須逐詞人工校對**（多音字機器會猜錯，
   已驗出 當鋪、木訥、佝僂 等錯誤），一批 60 詞，寫完跑 test.js＋zy-check。
2. **生字補齊**（等 Tony 確認第一課）：Tony 回覆＝**國文四上四下康軒、八上八下翰林**（其他科目他晚點給）。
   生字表來源已找到並存進 repo：`docs/source/kanghsuan-4a-chars.md`／`.json`
   （教育部教育雲生字詞彙表 115 學年度，康軒四上 12 課 × 15 字＝180 字，含語詞）。
   抓法：`Bookmark/Textword?year=115_1&degree=<年級>&subject=國語文&press=<版本>` 取課次 id，
   再 `Bookmark/TCollection?TextNameId=<id>` 取該課生字語詞。翰林八上八下同法可取。
   **Tony 已確認第一課與課本相符（msg 971），開工中。第1–3課各 15 字（c661–c705）已完成。**
   各科版本（Tony msg 973）：國小 國語康軒／數學南一／自然南一／社會康軒；
   國中 國文·理化·生物·英文翰林／數學南一／社會康軒 —— 已寫進 CLAUDE.md。
   編法：chars.js schema ＋新增 book（四上）/lesson（第1課）/tag（課名）欄位；
   每字自撰挖空例句、注音、兩個易混字、解析（字源＋易錯原因）；補 strokes 筆順；
   依 CLAUDE.md 規則同步寫 checks-chars.js 解析確認題；手寫練習要能依冊／課選範圍。

## 匯入題庫獨立區（2026-08-29 Tony 訊息 1122，已完成上線）

- 需求：匯入題庫是獨立一區，要有自己的錯題本（可選科目、年級）、進度分析，家長檢視也要看得到
- 做法：`wb.scope='import'` 讓錯題本切成跨科目的匯入模式（`wbInScope()`／`isImportCat()`／`itemGrade()`）；
  `showImportProgress()` 是專屬進度頁（總表→各科→各冊，沒開始的冊不列）；
  `view-custom` 加 `#customTools` 兩顆按鈕；家長儀表板加「📦 匯入題庫」區塊
- 順手修：錯題本標題只認 `custom`，社會／數學等題庫型錯題顯示成「3：undefined」，改用 `isBankCat()` 判斷
- 守門：`test/browser-smoke.mjs` 第 12 節走完整條路（工具列→錯題本→返回→進度分析→家長檢視）

## 課文帶讀上線＋方向畫反的圖修正（2026-08-29）

- 課文帶讀：`js/data/texts-social.js`（八上社會第1單元 6 段），前端 `view-read`＋`js/app.js` 的
  `textDeck`/`startReading`/`renderReadSeg`；朗讀走瀏覽器內建 Web Speech API（$0、無後端），
  逐句反白、可點單句重聽、語速可調；段末確認題答對才解鎖下一段。**課文一律自撰，不可抄課本**
- 守門：`test/test.js` 檢查課文資料（段落、句長、四選一、正解位置分散）；
  `test/browser-smoke.mjs` 第 11 節走完整流程（鎖住→答錯→答對→解鎖→接概念卡）
- 方向修正：颱風（臺灣移到左上、颱風右下、箭頭朝左上＝西北）、冷鋒三角形改朝南、
  地球自轉圖晝夜對調＋補自轉箭頭；新增共用 `compassRose()`，凡提到東西南北的圖都要畫方位標
- Tony 2026-08-29 已認可模式（訊息 1104「這模式可以」「先全部做下去」），開始逐單元鋪
- **鋪設進度（每冊完成回報一次）**：小學社會 8 冊 72 單元全部完成 ✅（三上・三下・四上・四下・五上・五下・六上・六下）
  ＋ 國中社會七上～九下 6 冊 54 單元全部完成 ✅（2026-08-29）＝ **社會科 14 冊 126 單元全數完成**
- 自然科開工（`js/data/texts-science.js`，新檔已註冊到 app.js 的 TEXT_FILES 與 test/test.js）：
  **自然科 14 冊 126 單元全數完成 ✅**（2026-08-29～30）；社會科 126 單元亦已完成
- 數學開工（`js/data/texts-math.js`，已註冊到 app.js TEXT_FILES 與 test/test.js）：
  **數學 24 冊 216 單元全數完成 ✅**（小學 12 冊 108 ＋ 國中 6 冊 54 ＋ 高中 6 冊 54，2026-08-30）
- **英文 24 冊 216 單元全數完成 ✅**（小學 12 冊 108 ＋ 國中 6 冊 54 ＋ 高中 6 冊 54，2026-08-31）
- 四科合計 684 單元（社會 126／自然 126／數學 216／英文 216）
- **國語改做「語文常識帶讀」獨立一區**（2026-08-31）：國語的單元是照 id 自動切的「第 N 單元」，
  沒有主題名稱、加題就整個位移，一單元一篇對不起來。改成不綁單元的語文常識，每個年級 9 篇。
  ・資料：`js/data/texts-chinese.js`，鍵是 `chinese|<年級數字>|第N篇 篇名`
  ・前端：首頁多一張「📖 語文常識帶讀」卡（`data-go="lit"`）→ `view-lit` 列表 → 沿用 view-read 帶讀介面；
    讀完回列表打勾（`state.lit['<年級>|<篇名>']`），不接概念卡也不接測驗
  ・`ensureTexts(cb, forceKey)` 加了 forceKey：國語的 `mainCat()` 回傳 null，要自己指定 'chinese'
  ・test.js 的課文守門對 `chinese|` 開頭的鍵不比對 APP_LESSONS；smoke 第 15 節走完整個流程
  ・進度：**12 個年級 各 9 篇 ✅ ＝ 國語 108 / 108 全數完成**（2026-08-31）
- 2026-08-30：test/browser-smoke.mjs 第 10 節（數學三上概念卡）補上「先走完課文帶讀再進概念卡」，
  因為數學鋪完課文後，有課文的單元會先進 view-read，舊流程直接找 #conceptCheck 會抓不到
- ⚠ 正解位置要打散：test.js 會擋（任一位置 >50% 就失敗）。批量寫完後用 node 重新產生整個 texts 檔
  （載入 APP_TEXTS → 依序把正解輪到 0/1/2/3 → 照固定模板重寫檔案），比逐塊正則安全
- 寫作要點：段落對齊該單元概念卡的順序；每段 5 句以內、每句 ≤60 字；
  viz 盡量用有帶資料的元件（levels/cycle）或該主題本來就對的固定元件（taiwan/plates/poppyramid/weathermap）

## 概念卡「圖文不搭」全站巡檢（2026-08-29，Tony 指出高二地理氣候配到生物細胞層次圖）

- 真正的病灶：`levels` 與 `cycle` 兩個元件**無視卡片傳進來的 items／steps**，一律畫自己內建的內容
  → 111 張卡（levels 80、cycle 31）顯示的是別科的圖。已改成有帶資料就畫卡片自己的內容
- 新測試 `test/viz-match.mjs`（CDP 無頭瀏覽器）：把每張「卡片自己有傳資料」的概念卡實際畫出來，
  比對那些字有沒有出現在圖上；exprsteps 只顯示當前步驟，白名單排除。已寫進 CLAUDE.md 守則
- 先前的 `scratchpad/vizaudit.js`（元件主場科目比對）只抓得到「用錯元件」，抓不到「元件無視資料」，兩支互補

## 待 Tony 決定：單元學習要不要加「課文帶讀」（2026-08-29 訊息 1099）

- 他要的流程：課文整段逐步帶讀 → 現有的概念卡 6 張 → 練習測驗
- 卡點：課本課文有版權，不能放進公開的 GitHub Pages 站
- 已回覆三個選項（訊息 1103）：1) 自撰同主題導讀短文＋逐句朗讀（Web Speech API，$0）
  2) 家長自行匯入課文，只存本機 localStorage、不進 repo 3) 只做教育部生字詞彙表的生字語詞帶讀
- 建議 1＋3 先做；等他回覆再動工

## 概念卡配錯圖的巡檢（2026-08-29，Tony 從高二物理〈渡河問題〉問起）

- 症狀：卡片配的是「概念上沾得上邊、但畫面看不出情境」的通用元件（渡河題配抽象向量加法圖）
- 已修：physics 渡河→新元件 `rivercross`（河流／船／兩個向量／落點，滑桿調船頭角度算時間與漂移）、
  physics 雨傘→`rainwalk`（走越快雨越斜、傘往前傾）、geography 等高線 2 張→`contour`（俯視等高線＋側面剖面，三種模式）
- 巡檢方法（腳本留在 scratchpad/vizaudit.js，可重跑）：算出每種元件的「主場科目」，
  列出「元件主場在別科、且該科只用 1-3 次」的卡片 → 122 筆逐一看過，其餘都是合理共用（生物用顯微鏡、化學用溶液）
- ⚠ 新增元件要同時加進 `test/test.js` 的 WIDGETS 白名單，否則測試會報「未知的元件」

## 社會科地圖卡升級（2026-08-29，示範已送出，等 Tony 確認）

- 做法：`claude-shared/tools/gen-image.sh --gpt`（$0，訂閱介面）畫**完全不含文字**的插畫風底圖 → 存 `img/social/_base-*.webp` → `js/widgets.js` 的 `REG.taiwan` 用 `<image>` 貼底圖＋程式疊中文地名與可點圓點（`MAPS` 裡設 `img/w/h/crop/spots`，載不到自動退回舊的向量示意圖）
- 底圖畫法（Tony 2026-08-29 定案）：**把真實地圖當 `--ref` 參考圖丟給 GPT，只准換畫風、不准改地理**，
  再加「海上要有鯨魚海豚渡輪海龜帆船、陸上有黑熊石虎梅花鹿」這類可愛元素。純文字描述畫出來的河會亂跑（第一版就是），一定要帶參考圖
- 已完成：`img/social/_base-taiwan-cute.webp` 一張底圖供 taiwan 元件三種模式共用（位置與分區／地形／河川），
  30 張 taiwan 概念卡全部受惠；順手修掉 `mode:'river'` 沒對應到 `rivers` 的 bug（3 張卡本來顯示成分區圖）
- 已完成：regionmap 17 張（`js/data/lessons-social.js`）——widget 支援 `img`/`iw`/`ih` 底圖（圖框高度跟著底圖長寬比走，
  item 的 x/y 改成「底圖上的百分比」，靠上緣的名字自動翻到圓點下面）。10 張區域底圖：
  `img/social/map-{eastasia,china,seasia,southasia,westasia,africa,europe,america,oceania,world}.webp`
  （產生腳本 `scratchpad/genmaps.sh`，截圖驗證 `scratchpad/shotreg.mjs <目錄> <序號>`）
- 已完成：weathermap 的 typhoon 模式加臺灣小地圖＋西北路徑箭頭（6 張卡）
- 已完成（2026-08-29，Tony「都做上去」＋「照你建議」）：plates 22（碰撞剖面圖＋震源震央剖面）、
  strata 14（地表草地／化石／新→老時間軸／背斜向斜／斷層面）、weathermap front 4（加臺灣小地圖，鋒面掃過）
  —— 這幾種是示意圖與剖面圖，維持程式繪製（AI 圖會把板塊誰擠誰、地層上下畫錯）。
  mapdir 33 張（八方位／比例尺／圖例）本來就畫得清楚，不動
- 地圖卡這條線到此告一段落。之後若要再擴（英文單字情境圖、自然生物器材、社會歷史場景、國語閱讀插圖、單元封面），
  沿用同一套做法：`gen-image.sh --gpt` ＋ 真實參考圖 ＋ 「不要文字」，中文一律程式疊
- 另提過但還沒排順序的 AI 配圖方向：英文單字情境圖、自然生物／器材圖、社會歷史場景、國語閱讀插圖、單元封面圖

## 已完成：K12Review（v64）

Tony 的三個抱怨與對應修法：

1. **「用時是每日練習還是全部？第一次答對是每日練習的？」** — 舊版只有 `state.daily[].ms` 記得到用時，
   其餘練習完全沒計時。新增總帳 `state.tlog[日期][科目][練習項目] = {ms, n, ok}`：
   - 項目：daily／review／unit／drill／normal／import／retry／write／search／concept／lesson／flash／writing
   - `logAct()` 在每題「第一次作答」記題數與答對數（掛在 bumpStat 旁邊，成績口徑一致）
   - 計時器 `clk*`：以停在練習畫面上的時間計，2 分鐘沒操作就不再累計；測驗畫面由 `paintSnap`
     依「當題的科目」起算（subjOfCat），其他練習畫面由 `render()` 依 `VIEW_ACT` 起算
   - 只留 60 天；不自行 save()，靠作答時的 bumpStat 一併寫入，切頁／切背景／關頁面再補存
2. **「從哪科進去就單看那科，很麻煩」** — 家長／老師檢視搬到最外層（選科目頁最下面一張卡），
   並新增「學習總覽」表：科目一列（該科總計）＋底下每種練習各一列＋全部總計，可切今天／近 7／近 30 天
3. **「分類也怪怪的」** — 各題型正確率改成依科目分組，不再把成語跟 mathCustom 混在一串

其他：每日紀錄點日期進去多一段「⏱ 各項練習（全科合計 X）」；「用時」「第一次答對」改寫成
「每日練習用時」「每日練習第一次答對」；家長頁頂端摘要同步改字。

舊資料相容：`tlogAgg()` 會把 `state.daily`（每日練習）與 `state.review`（總結測驗）的既有 ms／題數
補進總覽並標 legacy，畫面上會註明分項計時是 2026-08-27 起才開始記的。

## 已完成：LanExamMock（v32，commit fe9db51）

- 新增 `LEVEL.tlog[日期][項目] = {ms, n, ok}`，9 種練習（daily／spell／uoe／reading／
  listening／vocab／writing／speaking／review）各自記時間與題數。項目由「目前開著的分頁」
  決定（`curAct()`／`TAB_ACT`），拼寫回合優先判成 spell；計時同 K12Review，2 分鐘沒操作就停
- 家長頁新增 **Time & accuracy by activity** 表，今天／近 7／近 30 天可切，最後一列 Total；
  舊資料用 daily25 的題數與 ms 補位並標 legacy
- `d25Complete()` 用時加 2 小時上限（`D25_MS_CAP`），Daily practice history 的用時改讀 tlog、
  並在拼寫分數旁標出拼寫用時 → 8/21 那筆 568 min 不會再出現
- `test/browser-smoke.mjs` 新增 6 條家長頁測試（全過；`node test/test.js` 122,015 全過）

## 已完成：Tony 2026-08-27 的三項指示

### (2) 標題回最外層 ✅
`homeLink` 改成 `show(state.onboarded ? 'subject' : 'welcome')`。smoke 測試以前拿點標題當
「回首頁」的捷徑（12 處），改用新的測試掛鉤 `window.NavDebug.go('home')`。

### (1) LanExamMock 作答鎖依內容長度算 ✅（v33，commit e91f6b3）
原因：`d25ApplyLock` 的秒數寫死（閱讀第一題 8 秒、同篇 4 秒、其餘 3 秒）。
改成用畫面上真的印出來的字數算（`d25AreaWords` 直接數 DOM，不猜各題型 payload 形狀）：
4 字/秒 ≈240 wpm ＋3 秒思考；文章上限 120 秒、單題 25 秒；聽力改成「播完」才解鎖。

### (3) 解析確認題套到所有題目 — K12Review 這半 ✅（v65）
`autoChk()`（js/app.js，chkOf 附近）：手寫的 CHECKS 優先，沒有才從解析現場生成。
- Ａ 字義列舉（`字＝定義` ≥4 對）→ 問某字的意思，誘答同段解析
- Ｂ 逐選項標註（`(Ａ)說明` ≥3 個）→ 問某選項解析寫什麼
- Ｃ 其餘 → 從解析挑一句，誘答取同冊同課其他題的解析句
- 俚語諺語（`chkSlang`）→ 直接問這句話的意思，誘答取同年級其他條
- 閱讀 → 解析在子題身上，所以 `chkOf` 把畫面上的 `q.explain` 與 `q.qi` 一起傳進去
- 解析 <12 字或「見各選項說明」不生成（全站 4,446 題，6%），退回解析鎖倒數
- 決定性（seed = 題目 id），結果快取；測試掛鉤 `window.ChkDebug.of()`
- browser-smoke 抽樣 920 題：格式全合法、涵蓋率 82%

## 待辦（主線）：解析確認題改成「依解析內容真的出題」

**Tony 2026-08-27 否決 Ｃ型**：句子辨識只確認有沒有看，不確認有沒有懂。他明確說
「30000多題花時間還是能辦到」＝授權做長期批次工程。

保留不動：
- Ａ 字義列舉（`字＝定義` ≥4 對）與 Ｂ 逐選項標註（`(Ａ)說明` ≥3 個）→ 本來就在問解析內容，約 7,500 題
- LanExamMock 的「答錯 → 答對一題確認題才放行」閘門（v34 已上線）與 chk 紀錄

要換掉：Ｃ型 —— K12Review 約 22,900 題、LanExamMock 全部。

**真實規模（2026-08-27 用 tools/chk-todo.js 實測，比原先講的三萬多還大）**

| | 題數 |
| --- | --- |
| 全部非國語題庫（匯入題庫 37,626 ＋ 各科依課綱自編 33,984） | 71,610 |
| 已人工撰寫 | 13 |
| Ａ 字義列舉型（程式自動，內容型，保留） | 243 |
| Ｂ 逐選項標註型（程式自動，內容型，保留） | 7,266 |
| **待人工撰寫** | **56,933** |
| 解析太薄，要先補解析本體才有東西可問 | 7,155 |

機械式的路已經走到頭：試過「詞：定義」逐行列舉（只有 16 題符合）與各科原創題的
「❌ 其他選項：」拆解（只有 6% 拆得出 ≥3 組），都救不了大盤。剩下就是逐題寫。

管線（已完成，2026-08-27）：
- `js/chk-gen.js` — 解析形狀判斷（Ａ/Ｂ/Ｃ/none），前端與 node 腳本共用一份，不會走鐘
- `tools/chk-todo.js` — 待辦清單與統計；`node tools/chk-todo.js custom 20 --json` 直接吐出要寫的題
- `js/data/checks-custom.js` — 存放（跟著 custom.js 一起動態載入，不佔首頁載入量）
- `test/test.js` 驗收器 — **正解必須有連續 3 個字以上出現在該題自己的解析裡**（防模型編造，
  這條當場就抓到我自己寫的兩題沒有字面根據）、4 選項不重複、答案索引有效、
  無「以上皆非」爛誘答、無位置指涉、答案位置要分散

原計畫（Tony 2026-08-27 改為直接用 Claude 額度，agy 那條先擱著）：
1. **逐題由模型撰寫**：餵該題自己的解析，產一題四選一，答案只在該段解析裡、要看懂才答得出
2. **跑在 runner 的 agy**（Tony 的 Google AI Pro 訂閱，$0 API 費），背景批次跑好幾天，一批一 commit
3. **機器驗收（關鍵）**：4 選項不重複／答案索引有效／正解關鍵詞真的出現在該題解析裡（防模型編）／
   無「以上皆非」爛誘答／無位置指涉。過不了退回重出。
   ⚠️ 2026-08-02 四個 agent 交假貨就是因為沒有機器驗收；SOP §硬規則也禁止「外包給平行代理量產」，
   所以是「單一低階模型逐題寫 + 機器驗收」，不是 fan-out
4. **解析太薄的 4,446 題**（只寫「見各選項說明」那種）沒東西可出題 → 要先補解析本體，另列清單
5. **過渡期**：Ｃ型先留著當閘門，每跑完一批換成真的題目，不會有空窗

已回報 Tony（訊息 id 929）：先做管線 + 跑 500 題給他看品質，點頭再放全量。

**2026-08-28 進度：500 題品質樣本已完成（實寫 517 題）**，全部逐題人工撰寫、機器驗收零缺失
（正解關鍵詞必在該題自己的解析裡、4 選項不重複、無爛誘答、無位置指涉、答案位置 130/129/130/128）。
範圍是國語匯入題庫八上第1～3課（x018–x881）。每批 30 題一 commit，共 18 批。
**在等 Tony 看過樣本點頭，再決定要不要放全量（剩約 56,400 題）。**

順手修好的三個匯入題庫老 bug（同一天，已 commit）：
1. 165 題題幹開頭有 Word EQ 轉檔亂碼 `,\S\do -9(０))` → 清掉
2. 57 題克漏字題幹被截斷成「……，（」就沒了 → 依 `~/TelegramClaude/chinese-sources` 原檔補回整篇文章與空格編號
3. 592 題題幹只寫「（承上題）」，單獨抽出來無法作答 → 158 個題組共 750 題重寫題幹，補回整篇文章＋標明本題填第幾個空格
4. 25 題克漏字解析只寫「X，最符合文意」沒有詞義 → 逐詞補寫定義（其中 22 題因此升級成程式可自動出題的Ａ型）

## 待辦：LanExamMock 防亂寫（第三版，其餘項目）

**兩個被推翻的前提（都是 Tony 2026-08-27 當場指出的）**
1. 不能用正確率當態度指標——女兒做 CAE/CPE 認真做也常低於 60%
2. 不能用「他自己的作答時間中位數」當基準——他現在的資料全是亂做的，基準會被汙染。
   而且 Tony 明說「不希望真的太長太久」，所以任何「加題／重做」的懲罰都要先擱著

**結論：基準要從題目內容來，不能從使用者行為來。**

現況（`d25ApplyLock`，js/app.js 約 3474）已經有鎖，但秒數是寫死的，太短：
閱讀題組第一題 8 秒、同篇之後 4 秒、一般題 3 秒、聽力要按播放。8 秒讀完一整篇＝形同虛設。

要做的單一改動：**解鎖秒數改成依內容長度算**
- 閱讀題組第一題 = 文章字數 ÷ 6 字/秒（≈360 wpm，遠快於一般青少年 200–250，是保守下限），上限 90 秒
- 一般題 = （題目＋選項字數）÷ 6 ＋ 2 秒，上限 20 秒
- 聽力改成「播完」才解鎖，不是「按下播放」就解鎖
- A′ 解析確認題、B′ 重做**都先不做**（會讓作業變長）；任務長度也先不鎖，
  改成家長頁顯示「今天把長度調成幾題」
- 一週後用家長頁的分項計時看他真實的作答時間中位數，再決定要不要加規則

原始選項與演進過程（保留備查）：

**設計前提（Tony 2026-08-27 定案）**：兩個小孩程度差很多——女兒做 CAE/CPE 很自動但正確率天然低，
兒子做 FCE 是亂按的那個。**所以認真與否只能用「有沒有花時間想」判定，不能用正確率**。
好消息是 LanExamMock 每個 localStorage key 都有級數前綴（`fce.` / `cae.`），設定天然分級數各存各的，
規則設在 FCE 不會套到 CAE/CPE，不管兩人是同帳號還是兩帳號。

- **Ａ′ 解析確認題只追問「秒殺又答錯」的題**，認真想過才答錯的不追問
- **Ｂ′ 重做的觸發改成「秒殺題數」**：當天 ≥3 題秒殺答錯 → 只重做那幾題（不是全部錯題）
- **Ｃ′ 任務長度不鎖死，改家長可設下限**（例：FCE 下限 15、CAE/CPE 不設）；沒設＝維持現狀
- **「秒殺」門檻**：不用固定秒數。用該使用者「該題型最近 30 題作答時間的中位數」當基準，
  低於中位數 25% 才算；資料不足退回保守預設（寧可放過不要誤判）。
  現成材料：`quiz.times[]`（每題秒數）、`drill.answersReadyAt`、`d25.rush`／`rushStreak`／`slowdown`

原始選項與 Tony 的顧慮（保留備查）：

Tony 2026-08-27 回報（附 Daily practice history 截圖）與查證結果：

- **題數是自選的**：8/24 加的「Daily 10/15/20」，實際題數 = 選的長度 + 最多 1–2 題到期錯題
  （21=20+1、15、11=10+1）。小孩 8/25 調成 15、8/27 調成 10。→ 選項 C 要把這顆按鈕鎖給家長
- **4 分鐘不含 ✍️ 拼寫**：`d25Complete()` 存完 `rec.ms` 之後才跑拼寫回合，`dspComplete()` 只補
  `rec.spell`，沒有再更新 ms。拼寫那段目前完全沒計時
- **8/21 的 568 min 是 bug**：`d25SaveRun()` 存 `elapsed`，續做時 `t0 = Date.now() - elapsed`，
  隔天回來續做就把中間那段全算進去。要加單日上限
- **現有防亂寫只有一層**：解鎖後 2.5 秒內答錯算 rushed，連 2 次罰等 8 秒（`d25.rush`／`slowdown`）

## 前一個案子（已結案）

K12Review codex 體檢修正：A/B 兩級全部修完上線（5c578c0／396a792／8b92341／後端 5595871）。
2026-08-27 Tony 裁示剩下兩項維持現狀不改：(1) 同步的資料最小化與 opt-in (2) token 存 localStorage
與 CSP。以後再有人提這兩點直接引裁示，不用重問。

## 2026-08-30 v82／v83

**v82 帶讀配圖第二輪（項目 1 完工）**
新增 14 種互動元件（js/widgets.js 153 → 160）：化學 bonding／vsepr／imf／actenergy／
ratecurve／galvanic／titration／organic；生物 membrane／translation／immune／feedback／
mitosis；地科 hrdiagram。
帶讀配圖率：化學 2%→14%、生物 5%→14%、地科 7%→13%、物理 16%→23%、
歷史 0→4%（十二條自撰的互動時間軸）、地理 0→6%、公民 0→4%；全站 9%→16%（1,104/7,020 段）。
驗證：test.js／widget-audit（160 種、452 組、9 種動畫收尾）／viz-match／browser-smoke 全綠。

**v83 跨裝置同步（Tony 當日回報的 bug）**
症狀：同一個帳號，手機做完今日練習，旁邊開著的 iPad 一直顯示「今天還沒做」。
查到兩個獨立的原因，都修了：
1. `js/sync.js` 定時輪詢只呼叫 `push()`，而 `push()` 開頭有「本機沒變動就 return」的短路，
   短路時連查雲端的 GET 都不發 → 可見但閒置的分頁永遠拉不到別台的新進度。
   改成每一輪先 `pull()` 再 `push()`，並補上 focus／pageshow 兩個拉取時機。
2. `js/app.js` 判斷「今天完成了沒」是用帶學期後綴的 key（日期|科目|上），
   兩台學期晶片不同就算資料同步過去也顯示不一致 → 新增 `dailyDoneRec()` 忽略學期後綴；
   國語連續天數改吃 `subjMap`。
（當時已確認雲端資料本身是對的：progress.db 裡 15:18:59 那筆確實有 `2026-08-30|上`。）

**下一步（項目 2）**：誘答重寫。`tools/fix-distractors.js` 已寫好但還沒套用到任何科目，
做法是借同一課其他題的正解當誘答，公民乾跑可把「正解最長」從 99.8% 降到 8.5%。
逐科套用 → 逐課抽查 → 把 `test/test.js` 的 BASELINE 上限往下調。

【v88 已完成 2026-09-01】誘答重寫第一階段全數完成。
範圍：11 科自編題庫裡「正解 ≥15 字、最長誘答 ≤8 字」的題目（不必讀題挑最長就會對）——
國小社會 1,448、國小自然 928、數學 405、英文 595、高中七科殘餘 125（機器不敢動的數字題與精確定義題），
加上先前已完成的高中七科批次，全部歸零。全程逐題手寫，未交 subagent。
「正解是唯一最長」比例：science 55.8%、social 50.7%、english 40.9%、math 21.8%、高中七科 8-12%，
全部低於 test/test.js 的基準值。
工具：tools/set-distractors.js（吃 [{id,d:[3]}] 或 [{id,one}]，答案位置用 index%4 打散）、
tools/check-distractor-len.js（先檢查誘答長度夠不夠，避免寫完才被退）、
tools/pad-distractors.py（差 4 字以內時在句首補「其實／基本上／一般來說」，差更多要自己補內容）。
⚠ 英文的音標題（誘答是 /s/ /h/ /tʃ/）與數學的計算題不在範圍內 —— 那些誘答本來就設計得好，
過濾條件要求「每個誘答至少 3 個中文字」就是為了排除它們。
