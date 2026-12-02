# 自然科原創題庫的來源檔（一冊一個 jsonl）

一行一題 JSON，`id` 隨便給（`x1`、`y1`…），重建時由 `--renumber n` 統一編號。
檔案順序＝年級順序（三上～九下，自然科從三年級才有）。

⚠️ **加題一律開新的 `<冊>-addN.jsonl`，並放在重建指令的最後面**：`--renumber` 是照
「檔案順序 → 檔內順序」重編號，加在尾巴既有題目的 id 才不會位移（id 一變，使用者
的錯題本就會對到別題）。新題的 `book`／`lesson` 照舊填，前端依這兩個欄位分單元，
放在陣列尾巴不影響單元歸屬。

| 檔案 | 冊 |
| --- | --- |
| n3.jsonl / n3b.jsonl … n9.jsonl / n9b.jsonl | 三上 / 三下 … 九上 / 九下（各 9 單元） |
| n5-add1.jsonl / n5-add2.jsonl | 五上加題（2026-08-20，補到每單元 24 題） |
| n5b-add1〜add3.jsonl | 五下加題（2026-08-21，補到每單元 24 題） |
| n6-add1 / n6-add2.jsonl | 六上加題（2026-08-21，補到每單元 24 題） |
| n6b-add1〜add3.jsonl | 六下加題（2026-08-21，補到每單元 24 題） |
| n3-add1〜add3.jsonl | 三上加題（2026-08-21，補到每單元 24 題） |
| n3b-add1〜add3.jsonl | 三下加題（2026-08-21，補到每單元 24 題） |
| n7-add3.jsonl | 七上加題（2026-08-25，補到每單元 32 題） |
| n7b-add3.jsonl | 七下加題（2026-08-25，補到每單元 32 題） |
| n8-add3.jsonl | 八上加題（2026-08-26，補到每單元 32 題） |
| n8b-add3.jsonl | 八下加題（2026-08-26，補到每單元 32 題） |
| n9-add3.jsonl | 九上加題（2026-08-26，補到每單元 32 題） |
| n9b-add3.jsonl | 九下加題（2026-08-26，補到每單元 32 題） |
| n3-add4.jsonl | 自然三上加題（2026-08-26，補到每單元 32 題） | — |
| n3b-add4.jsonl | 自然三下加題（2026-08-26，補到每單元 32 題） | — |
| n4-add3.jsonl | 自然四上加題（2026-08-26，補到每單元 32 題） | — |
| n4b-add3.jsonl | 自然四下加題（2026-08-26，補到每單元 32 題） | — |
| n5-add3.jsonl | 自然五上加題（2026-08-26，補到每單元 32 題） | — |
| n5b-add4.jsonl | 自然五下加題（2026-08-26，補到每單元 32 題） | — |
| n6-add3.jsonl | 自然六上加題（2026-08-26，補到每單元 32 題） | — |
| n6b-add4.jsonl | 自然六下加題（2026-08-26，改走具體事實題路線後重做，補到每單元 32 題） | — |
| n5-add4.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add4.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add5.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add4.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add5.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add5.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add6.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add5.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add6.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add6.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add7.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add6.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add7.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add7.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add8.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add7.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add8.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add8.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add9.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add8.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add9.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add9.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add10.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add9.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add10.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add10.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add11.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add10.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add11.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add11.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add12.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add11.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add12.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add12.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add13.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add12.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add13.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add13.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add14.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add13.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add14.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add14.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add15.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add14.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add15.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add15.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add16.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add15.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add16.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add16.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add17.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add16.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add17.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add17.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add18.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add17.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add18.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add18.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add19.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add18.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add19.jsonl | 五上逐題詳解（12/01） | 9 題 |
| n8-add19.jsonl | 八上逐題詳解（12/01） | 9 題 |
| n5b-add20.jsonl | 五下逐題詳解（12/01） | 9 題 |
| n8b-add19.jsonl | 八下逐題詳解（12/01） | 9 題 |
| n5-add20.jsonl / n8-add20.jsonl | 五上、八上詳解（12/02） | 各 9 題 |
| n5b-add21.jsonl / n8b-add20.jsonl | 五下、八下詳解（12/02） | 各 9 題 |
| sync-js-only.jsonl | 收納只存在 js 的 54 題（12/02，見文末） | 54 題 |
| n5-add21〜30 / n5b-add22〜31 / n8-add21〜30 / n8b-add21〜30 | 五上、五下、八上、八下詳解（12/02，原漏列於建置清單） | 各 3 題 |
| n5-add31.jsonl | 五上加題（12/02，小五國二翻倍，補到每單元 64 題） | 30 題 |
| n5-add32.jsonl | 五上加題（12/02，小五國二翻倍，補到每單元 64 題） | 30 題 |
| n5-add33.jsonl | 五上加題（12/02，小五國二翻倍，補到每單元 64 題） | 30 題 |
| n5b-add32.jsonl | 五下加題（12/02，小五國二翻倍，補到每單元 64 題） | 30 題 |
| n5b-add33.jsonl | 五下加題（12/02，小五國二翻倍，補到每單元 64 題） | 32 題 |
| n5b-add34.jsonl | 五下加題（12/02，小五國二翻倍，補到每單元 64 題） | 31 題 |
| n8-add31.jsonl | 八上加題（12/02，小五國二翻倍，補到每單元 64 題） | 30 題 |
| n8-add32.jsonl | 八上加題（12/02，小五國二翻倍，補到每單元 64 題） | 30 題 |
| n8-add33.jsonl | 八上加題（12/02，小五國二翻倍，補到每單元 64 題） | 30 題 |
| n8b-add31.jsonl | 八下加題（12/02，小五國二翻倍，補到每單元 64 題） | 30 題 |
| n8b-add32.jsonl | 八下加題（12/02，小五國二翻倍，補到每單元 64 題） | 30 題 |
| n8b-add33.jsonl | 八下加題（12/02，小五國二翻倍，補到每單元 64 題） | 33 題 |

重建：

```bash
node tools/tikuconv/build-bank.js science js/data/science.js tools/tikuconv/science/header.txt --renumber n \
  tools/tikuconv/science/n3.jsonl tools/tikuconv/science/n3b.jsonl \
  tools/tikuconv/science/n4.jsonl tools/tikuconv/science/n4b.jsonl \
  tools/tikuconv/science/n5.jsonl tools/tikuconv/science/n5b.jsonl \
  tools/tikuconv/science/n6.jsonl tools/tikuconv/science/n6b.jsonl \
  tools/tikuconv/science/n7.jsonl tools/tikuconv/science/n7b.jsonl \
  tools/tikuconv/science/n8.jsonl tools/tikuconv/science/n8b.jsonl \
  tools/tikuconv/science/n9.jsonl tools/tikuconv/science/n9b.jsonl \
  tools/tikuconv/science/n5-add1.jsonl \
  tools/tikuconv/science/n5-add2.jsonl \
  tools/tikuconv/science/n5b-add1.jsonl \
  tools/tikuconv/science/n5b-add2.jsonl \
  tools/tikuconv/science/n5b-add3.jsonl \
  tools/tikuconv/science/n6-add1.jsonl \
  tools/tikuconv/science/n6-add2.jsonl \
  tools/tikuconv/science/n6b-add1.jsonl \
  tools/tikuconv/science/n6b-add2.jsonl \
  tools/tikuconv/science/n6b-add3.jsonl \
  tools/tikuconv/science/n7-add1.jsonl \
  tools/tikuconv/science/n7-add2.jsonl \
  tools/tikuconv/science/n7b-add1.jsonl \
  tools/tikuconv/science/n7b-add2.jsonl \
  tools/tikuconv/science/n8-add1.jsonl \
  tools/tikuconv/science/n8-add2.jsonl \
  tools/tikuconv/science/n8b-add1.jsonl \
  tools/tikuconv/science/n8b-add2.jsonl \
  tools/tikuconv/science/n9-add1.jsonl \
  tools/tikuconv/science/n9-add2.jsonl \
  tools/tikuconv/science/n9b-add1.jsonl \
  tools/tikuconv/science/n9b-add2.jsonl \
  tools/tikuconv/science/n4-add1.jsonl \
  tools/tikuconv/science/n4-add2.jsonl \
  tools/tikuconv/science/n4b-add1.jsonl \
  tools/tikuconv/science/n4b-add2.jsonl \
  tools/tikuconv/science/n3-add1.jsonl \
  tools/tikuconv/science/n3-add2.jsonl \
  tools/tikuconv/science/n3-add3.jsonl \
  tools/tikuconv/science/n3b-add1.jsonl \
  tools/tikuconv/science/n3b-add2.jsonl \
  tools/tikuconv/science/n3b-add3.jsonl \
  tools/tikuconv/science/n7-add3.jsonl \
  tools/tikuconv/science/n7b-add3.jsonl \
  tools/tikuconv/science/n8-add3.jsonl \
  tools/tikuconv/science/n8b-add3.jsonl \
  tools/tikuconv/science/n9-add3.jsonl \
  tools/tikuconv/science/n9b-add3.jsonl \
  tools/tikuconv/science/n3-add4.jsonl \
  tools/tikuconv/science/n3b-add4.jsonl \
  tools/tikuconv/science/n4-add3.jsonl \
  tools/tikuconv/science/n4b-add3.jsonl \
  tools/tikuconv/science/n5-add3.jsonl \
  tools/tikuconv/science/n5b-add4.jsonl \
  tools/tikuconv/science/n6-add3.jsonl \
  tools/tikuconv/science/n6b-add4.jsonl \
  tools/tikuconv/science/n5-add4.jsonl \
  tools/tikuconv/science/n8-add4.jsonl \
  tools/tikuconv/science/n5b-add5.jsonl \
  tools/tikuconv/science/n8b-add4.jsonl \
  tools/tikuconv/science/n5-add5.jsonl \
  tools/tikuconv/science/n8-add5.jsonl \
  tools/tikuconv/science/n5b-add6.jsonl \
  tools/tikuconv/science/n8b-add5.jsonl \
  tools/tikuconv/science/n5-add6.jsonl \
  tools/tikuconv/science/n8-add6.jsonl \
  tools/tikuconv/science/n5b-add7.jsonl \
  tools/tikuconv/science/n8b-add6.jsonl \
  tools/tikuconv/science/n5-add7.jsonl \
  tools/tikuconv/science/n8-add7.jsonl \
  tools/tikuconv/science/n5b-add8.jsonl \
  tools/tikuconv/science/n8b-add7.jsonl \
  tools/tikuconv/science/n5-add8.jsonl \
  tools/tikuconv/science/n8-add8.jsonl \
  tools/tikuconv/science/n5b-add9.jsonl \
  tools/tikuconv/science/n8b-add8.jsonl \
  tools/tikuconv/science/n5-add9.jsonl \
  tools/tikuconv/science/n8-add9.jsonl \
  tools/tikuconv/science/n5b-add10.jsonl \
  tools/tikuconv/science/n8b-add9.jsonl \
  tools/tikuconv/science/n5-add10.jsonl \
  tools/tikuconv/science/n8-add10.jsonl \
  tools/tikuconv/science/n5b-add11.jsonl \
  tools/tikuconv/science/n8b-add10.jsonl \
  tools/tikuconv/science/n5-add11.jsonl \
  tools/tikuconv/science/n8-add11.jsonl \
  tools/tikuconv/science/n5b-add12.jsonl \
  tools/tikuconv/science/n8b-add11.jsonl \
  tools/tikuconv/science/n5-add12.jsonl \
  tools/tikuconv/science/n8-add12.jsonl \
  tools/tikuconv/science/n5b-add13.jsonl \
  tools/tikuconv/science/n8b-add12.jsonl \
  tools/tikuconv/science/n5-add13.jsonl \
  tools/tikuconv/science/n8-add13.jsonl \
  tools/tikuconv/science/n5b-add14.jsonl \
  tools/tikuconv/science/n8b-add13.jsonl \
  tools/tikuconv/science/n5-add14.jsonl \
  tools/tikuconv/science/n8-add14.jsonl \
  tools/tikuconv/science/n5b-add15.jsonl \
  tools/tikuconv/science/n8b-add14.jsonl \
  tools/tikuconv/science/n5-add15.jsonl \
  tools/tikuconv/science/n8-add15.jsonl \
  tools/tikuconv/science/n5b-add16.jsonl \
  tools/tikuconv/science/n8b-add15.jsonl \
  tools/tikuconv/science/n5-add16.jsonl \
  tools/tikuconv/science/n8-add16.jsonl \
  tools/tikuconv/science/n5b-add17.jsonl \
  tools/tikuconv/science/n8b-add16.jsonl \
  tools/tikuconv/science/n5-add17.jsonl \
  tools/tikuconv/science/n8-add17.jsonl \
  tools/tikuconv/science/n5b-add18.jsonl \
  tools/tikuconv/science/n8b-add17.jsonl \
  tools/tikuconv/science/n5-add18.jsonl \
  tools/tikuconv/science/n8-add18.jsonl \
  tools/tikuconv/science/n5b-add19.jsonl \
  tools/tikuconv/science/n8b-add18.jsonl \
  tools/tikuconv/science/n5-add19.jsonl \
  tools/tikuconv/science/n8-add19.jsonl \
  tools/tikuconv/science/n5b-add20.jsonl \
  tools/tikuconv/science/n8b-add19.jsonl \
  tools/tikuconv/science/n5-add20.jsonl \
  tools/tikuconv/science/n8-add20.jsonl \
  tools/tikuconv/science/n5b-add21.jsonl \
  tools/tikuconv/science/n8b-add20.jsonl \
  tools/tikuconv/science/sync-js-only.jsonl \
  tools/tikuconv/science/n5b-add22.jsonl \
  tools/tikuconv/science/n8b-add21.jsonl \
  tools/tikuconv/science/n5-add21.jsonl \
  tools/tikuconv/science/n8-add21.jsonl \
  tools/tikuconv/science/n5b-add23.jsonl \
  tools/tikuconv/science/n8b-add22.jsonl \
  tools/tikuconv/science/n5-add22.jsonl \
  tools/tikuconv/science/n8-add22.jsonl \
  tools/tikuconv/science/n5b-add24.jsonl \
  tools/tikuconv/science/n8b-add23.jsonl \
  tools/tikuconv/science/n5-add23.jsonl \
  tools/tikuconv/science/n8-add23.jsonl \
  tools/tikuconv/science/n5b-add25.jsonl \
  tools/tikuconv/science/n8b-add24.jsonl \
  tools/tikuconv/science/n5-add24.jsonl \
  tools/tikuconv/science/n8-add24.jsonl \
  tools/tikuconv/science/n5b-add26.jsonl \
  tools/tikuconv/science/n8b-add25.jsonl \
  tools/tikuconv/science/n5-add25.jsonl \
  tools/tikuconv/science/n8-add25.jsonl \
  tools/tikuconv/science/n5b-add27.jsonl \
  tools/tikuconv/science/n8b-add26.jsonl \
  tools/tikuconv/science/n5-add26.jsonl \
  tools/tikuconv/science/n8-add26.jsonl \
  tools/tikuconv/science/n5b-add28.jsonl \
  tools/tikuconv/science/n8b-add27.jsonl \
  tools/tikuconv/science/n5-add27.jsonl \
  tools/tikuconv/science/n8-add27.jsonl \
  tools/tikuconv/science/n5b-add29.jsonl \
  tools/tikuconv/science/n8b-add28.jsonl \
  tools/tikuconv/science/n5-add28.jsonl \
  tools/tikuconv/science/n8-add28.jsonl \
  tools/tikuconv/science/n5b-add30.jsonl \
  tools/tikuconv/science/n8b-add29.jsonl \
  tools/tikuconv/science/n5-add29.jsonl \
  tools/tikuconv/science/n8-add29.jsonl \
  tools/tikuconv/science/n5b-add31.jsonl \
  tools/tikuconv/science/n8b-add30.jsonl \
  tools/tikuconv/science/n5-add30.jsonl \
  tools/tikuconv/science/n8-add30.jsonl \
  tools/tikuconv/science/n5-add31.jsonl \
  tools/tikuconv/science/n5-add32.jsonl \
  tools/tikuconv/science/n5-add33.jsonl \
  tools/tikuconv/science/n5b-add32.jsonl \
  tools/tikuconv/science/n5b-add33.jsonl \
  tools/tikuconv/science/n5b-add34.jsonl \
  tools/tikuconv/science/n8-add31.jsonl \
  tools/tikuconv/science/n8-add32.jsonl \
  tools/tikuconv/science/n8-add33.jsonl \
  tools/tikuconv/science/n8b-add31.jsonl \
  tools/tikuconv/science/n8b-add32.jsonl \
  tools/tikuconv/science/n8b-add33.jsonl
node test/test.js
```

build-bank.js 會順便報：每冊題數與單元數、答案位置分布、id 重複、完全重複題。
撰寫規格見 `PROGRESS.md`（每單元 24 題＝一次段考 3 單元共 72 題；每題附
✅正解／❌其他選項為何不對／📚課綱重點）。

sync-js-only.jsonl（12/02）：建置清單補上之前漏列的 40 個 add 檔（n5-add21–30、n5b-add22–31、n8-add21–30、n8b-add21–30），並把只存在 js/data/science.js、不在任何 jsonl 的 54 題（五上 15、八上 15、五下 12、八下 12）收進這檔，順序照 js 現況，重建後 id 與題目內容不變。
