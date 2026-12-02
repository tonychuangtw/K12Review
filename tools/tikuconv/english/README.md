# 英文原創題庫的來源檔（一冊一個 jsonl）

一行一題 JSON，`id` 隨便給（`x1`、`x2`…），重建時由 `--renumber e` 統一編號。
檔案順序＝年級順序。規格見 `PROGRESS.md`（一冊 9 單元 = 3 段考 × 3 單元，每單元 8 題）。

| 檔案 | 冊 | 單元數 |
| --- | --- | --- |
| e1.jsonl / e1b.jsonl | 一上 / 一下 | 9 / 9 |
| e2.jsonl / e2b.jsonl | 二上 / 二下 | 9 / 9 |
| e3.jsonl / e3b.jsonl | 三上 / 三下 | 9 / 9 |
| e4.jsonl / e4b.jsonl | 四上 / 四下 | 9 / 9 |
| e5.jsonl / e5b.jsonl | 五上 / 五下 | 9 / 9（五上由原 7 單元 126 題重新歸單元而來） |
| e6.jsonl / e6b.jsonl | 六上 / 六下 | 9 / 9 |
| e7 ~ e12b.jsonl | 七上 ~ 十二下 | 各 9 |

重建（⛔ 24 冊一個都不能漏，漏掉的冊會整批消失）：

```bash
EF=tools/tikuconv/english
node tools/tikuconv/build-bank.js english js/data/english.js $EF/header.txt --renumber e \
  $EF/e1.jsonl $EF/e1b.jsonl $EF/e2.jsonl $EF/e2b.jsonl $EF/e3.jsonl $EF/e3b.jsonl \
  $EF/e4.jsonl $EF/e4b.jsonl $EF/e5.jsonl $EF/e5b.jsonl $EF/e6.jsonl $EF/e6b.jsonl \
  $EF/e7.jsonl $EF/e7b.jsonl $EF/e8.jsonl $EF/e8b.jsonl $EF/e9.jsonl $EF/e9b.jsonl \
  $EF/e10.jsonl $EF/e10b.jsonl $EF/e11.jsonl $EF/e11b.jsonl $EF/e12.jsonl $EF/e12b.jsonl \
  $EF/e5-add1.jsonl $EF/e5b-add1.jsonl $EF/e5b-add2.jsonl \
  $EF/e6-add1.jsonl $EF/e6-add2.jsonl $EF/e6b-add1.jsonl $EF/e6b-add2.jsonl \
  $EF/e7-add1.jsonl $EF/e7-add2.jsonl \
  $EF/e7b-add1.jsonl $EF/e7b-add2.jsonl \
  $EF/e8-add1.jsonl $EF/e8-add2.jsonl \
  $EF/e8b-add1.jsonl $EF/e8b-add2.jsonl \
  $EF/e9-add1.jsonl $EF/e9-add2.jsonl $EF/e9-add3.jsonl \
  $EF/e9b-add1.jsonl $EF/e9b-add2.jsonl \
  $EF/e4-add1.jsonl $EF/e4-add2.jsonl \
  $EF/e4b-add1.jsonl $EF/e4b-add2.jsonl $EF/e4b-add3.jsonl \
  $EF/e3-add1.jsonl $EF/e3-add2.jsonl $EF/e3-add3.jsonl \
  $EF/e3b-add1.jsonl $EF/e3b-add2.jsonl $EF/e3b-add3.jsonl \
  $EF/e2-add1.jsonl $EF/e2-add2.jsonl $EF/e2-add3.jsonl \
  $EF/e2b-add1.jsonl $EF/e2b-add2.jsonl $EF/e2b-add3.jsonl \
  $EF/e1-add1.jsonl $EF/e1-add2.jsonl $EF/e1-add3.jsonl \
  $EF/e1b-add1.jsonl $EF/e1b-add2.jsonl $EF/e1b-add3.jsonl \
  $EF/e10-add1.jsonl $EF/e10-add2.jsonl $EF/e10-add3.jsonl \
  $EF/e10b-add1.jsonl $EF/e10b-add2.jsonl $EF/e10b-add3.jsonl \
  $EF/e11-add1.jsonl $EF/e11-add2.jsonl $EF/e11-add3.jsonl \
  $EF/e11b-add1.jsonl $EF/e11b-add2.jsonl $EF/e11b-add3.jsonl \
  $EF/e12-add1.jsonl $EF/e12-add2.jsonl $EF/e12-add3.jsonl \
  $EF/e12b-add1.jsonl $EF/e12b-add2.jsonl $EF/e12b-add3.jsonl \
  $EF/e7-add3.jsonl \
  $EF/e7b-add3.jsonl \
  $EF/e8-add3.jsonl \
  $EF/e8b-add3.jsonl \
  $EF/e9-add4.jsonl \
  $EF/e9b-add3.jsonl \
  $EF/e10-add4.jsonl \
  $EF/e10b-add4.jsonl \
  $EF/e11-add4.jsonl \
  $EF/e11b-add4.jsonl \
  $EF/e12-add4.jsonl \
  $EF/e12b-add4.jsonl \
  $EF/e1-add4.jsonl \
  $EF/e1b-add4.jsonl \
  $EF/e2-add4.jsonl \
  $EF/e2b-add4.jsonl \
  $EF/e3-add4.jsonl \
  $EF/e3b-add4.jsonl \
  $EF/e4-add3.jsonl \
  $EF/e4b-add4.jsonl \
  $EF/e5-add2.jsonl \
  $EF/e5b-add3.jsonl \
  $EF/e6-add3.jsonl \
  $EF/e6b-add3.jsonl \
  $EF/e5-add3.jsonl \
  $EF/e8-add4.jsonl \
  $EF/e5b-add4.jsonl \
  $EF/e8b-add4.jsonl \
  $EF/e5-add4.jsonl \
  $EF/e8-add5.jsonl \
  $EF/e5b-add5.jsonl \
  $EF/e8b-add5.jsonl \
  $EF/e5-add5.jsonl \
  $EF/e8-add6.jsonl \
  $EF/e5b-add6.jsonl \
  $EF/e8b-add6.jsonl \
  $EF/e5-add6.jsonl \
  $EF/e8-add7.jsonl \
  $EF/e5b-add7.jsonl \
  $EF/e8b-add7.jsonl \
  $EF/e5-add7.jsonl \
  $EF/e8-add8.jsonl \
  $EF/e5b-add8.jsonl \
  $EF/e8b-add8.jsonl \
  $EF/e5-add8.jsonl \
  $EF/e8-add9.jsonl \
  $EF/e5b-add9.jsonl \
  $EF/e8b-add9.jsonl \
  $EF/e5-add9.jsonl \
  $EF/e8-add10.jsonl \
  $EF/e5b-add10.jsonl \
  $EF/e8b-add10.jsonl \
  $EF/e5-add10.jsonl \
  $EF/e8-add11.jsonl \
  $EF/e5b-add11.jsonl \
  $EF/e8b-add11.jsonl \
  $EF/e5-add11.jsonl \
  $EF/e8-add12.jsonl \
  $EF/e5b-add12.jsonl \
  $EF/e8b-add12.jsonl \
  $EF/e5-add12.jsonl \
  $EF/e8-add13.jsonl \
  $EF/e5b-add13.jsonl \
  $EF/e8b-add13.jsonl \
  $EF/e5-add13.jsonl \
  $EF/e8-add14.jsonl \
  $EF/e5b-add14.jsonl \
  $EF/e8b-add14.jsonl \
  $EF/e5-add14.jsonl \
  $EF/e8-add15.jsonl \
  $EF/e5b-add15.jsonl \
  $EF/e8b-add15.jsonl \
  $EF/e5-add15.jsonl \
  $EF/e8-add16.jsonl \
  $EF/e5b-add16.jsonl \
  $EF/e8b-add16.jsonl \
  $EF/e5-add16.jsonl \
  $EF/e8-add17.jsonl \
  $EF/e5b-add17.jsonl \
  $EF/e8b-add17.jsonl \
  $EF/e5-add17.jsonl \
  $EF/e8-add18.jsonl \
  $EF/e5b-add18.jsonl \
  $EF/e8b-add18.jsonl \
  $EF/e5-add18.jsonl \
  $EF/e8-add19.jsonl \
  $EF/e5b-add19.jsonl \
  $EF/e8b-add19.jsonl \
  $EF/e5-add19.jsonl \
  $EF/e8-add20.jsonl \
  $EF/e5b-add20.jsonl \
  $EF/e8b-add20.jsonl \
  $EF/sync-js-only.jsonl \
  $EF/e5b-add21.jsonl \
  $EF/e8b-add21.jsonl \
  $EF/e5-add20.jsonl \
  $EF/e8-add21.jsonl \
  $EF/e5b-add22.jsonl \
  $EF/e8b-add22.jsonl \
  $EF/e5-add21.jsonl \
  $EF/e8-add22.jsonl \
  $EF/e5b-add23.jsonl \
  $EF/e8b-add23.jsonl \
  $EF/e5-add22.jsonl \
  $EF/e8-add23.jsonl \
  $EF/e5b-add24.jsonl \
  $EF/e8b-add24.jsonl \
  $EF/e5-add23.jsonl \
  $EF/e8-add24.jsonl \
  $EF/e5b-add25.jsonl \
  $EF/e8b-add25.jsonl \
  $EF/e5-add24.jsonl \
  $EF/e8-add25.jsonl \
  $EF/e5b-add26.jsonl \
  $EF/e8b-add26.jsonl \
  $EF/e5-add25.jsonl \
  $EF/e8-add26.jsonl \
  $EF/e5b-add27.jsonl \
  $EF/e8b-add27.jsonl \
  $EF/e5-add26.jsonl \
  $EF/e8-add27.jsonl \
  $EF/e5b-add28.jsonl \
  $EF/e8b-add28.jsonl \
  $EF/e5-add27.jsonl \
  $EF/e8-add28.jsonl \
  $EF/e5b-add29.jsonl \
  $EF/e8b-add29.jsonl \
  $EF/e5-add28.jsonl \
  $EF/e8-add29.jsonl \
  $EF/e5b-add30.jsonl \
  $EF/e8b-add30.jsonl \
  $EF/e5-add29.jsonl \
  $EF/e8-add30.jsonl \
  $EF/e5-add31.jsonl \
  $EF/e5-add32.jsonl \
  $EF/e5-add33.jsonl \
  $EF/e5b-add31.jsonl \
  $EF/e5b-add32.jsonl \
  $EF/e5b-add33.jsonl \
  $EF/e8-add31.jsonl \
  $EF/e8-add32.jsonl \
  $EF/e8-add33.jsonl \
  $EF/e8b-add31.jsonl \
  $EF/e8b-add32.jsonl \
  $EF/e8b-add33.jsonl
node test/test.js
```

重建後先看 build-bank 印出的分冊統計（應為 24 冊、目前 3024 題），再 `git diff --stat`
確認只有新增沒有大量刪除，然後才 commit。

⚠️ **加題一律開新的 `<冊>-addN.jsonl`，並放在重建指令的最後面**：`--renumber` 照
「檔案順序 → 檔內順序」重編號，加在尾巴既有題目的 id 才不會位移（id 一變，使用者
的錯題本就會對到別題）。新題的 `book`／`lesson` 照舊填，前端依這兩個欄位分單元。

| 加題檔 | 範圍 |
| --- | --- |
| e5-add1.jsonl | 五上加題（2026-08-20，補到每單元 24 題） |
| e5b-add1 / e5b-add2.jsonl | 五下加題（2026-08-21，補到每單元 24 題） |
| e6-add1 / e6-add2.jsonl | 六上加題（2026-08-21，補到每單元 24 題） |
| e6b-add1 / e6b-add2.jsonl | 六下加題（2026-08-21，補到每單元 24 題） |
| e7-add1 / e7-add2.jsonl | 七上加題（2026-08-21，補到每單元 24 題） |
| e7b-add1 / e7b-add2.jsonl | 七下加題（2026-08-21，補到每單元 24 題） |
| e8-add1 / e8-add2.jsonl | 八上加題（2026-08-21，補到每單元 24 題） |
| e8b-add1 / e8b-add2.jsonl | 八下加題（2026-08-21，補到每單元 24 題） |
| e9-add1 / e9-add2 / e9-add3.jsonl | 九上加題（2026-08-21，補到每單元 24 題） |
| e9-add4.jsonl | 九上加題（2026-08-26，補到每單元 32 題） |
| e9b-add1 / e9b-add2.jsonl | 九下加題（2026-08-21，補到每單元 24 題） |
| e9b-add3.jsonl | 九下加題（2026-08-26，補到每單元 32 題） |
| e10-add4.jsonl | 十上加題（2026-08-26，補到每單元 32 題） |
| e10b-add4.jsonl | 十下加題（2026-08-26，補到每單元 32 題） |
| e11-add4.jsonl | 十一上加題（2026-08-26，補到每單元 32 題） |
| e11b-add4.jsonl | 十一下加題（2026-08-26，補到每單元 32 題） |
| e12-add4.jsonl | 十二上加題（2026-08-26，補到每單元 32 題） |
| e12b-add4.jsonl | 十二下加題（2026-08-26，補到每單元 32 題） |
| e4-add1 / e4-add2.jsonl | 四上加題（2026-08-21，補到每單元 24 題） |
| e4b-add1 / e4b-add2 / e4b-add3.jsonl | 四下加題（2026-08-21，補到每單元 24 題） |
| e3-add1 / e3-add2 / e3-add3.jsonl | 三上加題（2026-08-21，補到每單元 24 題） |
| e3b-add1 / e3b-add2 / e3b-add3.jsonl | 三下加題（2026-08-21，補到每單元 24 題） |
| e2-add1〜add3 / e2b-add1〜add3.jsonl | 二上／二下加題（2026-08-21，補到每單元 24 題） |
| e1-add1〜add3 / e1b-add1〜add3.jsonl | 一上／一下加題（2026-08-21，補到每單元 24 題） |
| e10-add1〜add3.jsonl | 十上加題（2026-08-21，補到每單元 24 題） |
| e10b-add1〜add3.jsonl | 十下加題（2026-08-21，補到每單元 24 題） |
| e11-add1〜add3.jsonl | 十一上加題（2026-08-21，補到每單元 24 題） |
| e11b-add1〜add3.jsonl | 十一下加題（2026-08-21，補到每單元 24 題） |
| e12-add1〜add3.jsonl | 十二上加題（2026-08-21，補到每單元 24 題） |
| e12b-add1〜add3.jsonl | 十二下加題（2026-08-21，補到每單元 24 題） |
| e9b-add1 / e9b-add2.jsonl | 九下加題（2026-08-21，補到每單元 24 題） |
| e7-add3.jsonl | 七上加題（2026-08-25，補到每單元 32 題） |
| e7b-add3.jsonl | 七下加題（2026-08-26，補到每單元 32 題） |
| e8-add3.jsonl | 八上加題（2026-08-26，補到每單元 32 題） |
| e8b-add3.jsonl | 八下加題（2026-08-26，補到每單元 32 題） |
| e1-add4.jsonl | 英文一上加題（2026-08-26，補到每單元 32 題） | — |
| e1b-add4.jsonl | 英文一下加題（2026-08-26，補到每單元 32 題） | — |
| e2-add4.jsonl | 英文二上加題（2026-08-26，補到每單元 32 題） | — |
| e2b-add4.jsonl | 英文二下加題（2026-08-26，補到每單元 32 題） | — |
| e3-add4.jsonl | 英文三上加題（2026-08-26，補到每單元 32 題） | — |
| e3b-add4.jsonl | 英文三下加題（2026-08-26，補到每單元 32 題） | — |
| e4-add3.jsonl | 英文四上加題（2026-08-26，補到每單元 32 題） | — |
| e4b-add4.jsonl | 英文四下加題（2026-08-26，補到每單元 32 題） | — |
| e5-add2.jsonl | 英文五上加題（2026-08-26，補到每單元 32 題） | — |
| e5b-add3.jsonl | 英文五下加題（2026-08-26，補到每單元 32 題） | — |
| e6-add3.jsonl | 英文六上加題（2026-08-26，補到每單元 32 題） | — |
| e6b-add3.jsonl | 英文六下加題（2026-08-26，補到每單元 32 題） | — |
| e5-add3.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add4.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add4.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add4.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add4.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add5.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add5.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add5.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add5.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add6.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add6.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add6.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add6.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add7.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add7.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add7.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add7.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add8.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add8.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add8.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add8.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add9.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add9.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add9.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add9.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add10.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add10.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add10.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add10.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add11.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add11.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add11.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add11.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add12.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add12.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add12.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add12.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add13.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add13.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add13.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add13.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add14.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add14.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add14.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add14.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add15.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add15.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add15.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add15.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add16.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add16.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add16.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add16.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add17.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add17.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add17.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add17.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add18.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add18.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add18.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add18.jsonl | 五上逐題詳解（12/01） | 9 題 |
| e8-add19.jsonl | 八上逐題詳解（12/01） | 9 題 |
| e5b-add19.jsonl | 五下逐題詳解（12/01） | 9 題 |
| e8b-add19.jsonl | 八下逐題詳解（12/01） | 9 題 |
| e5-add19.jsonl / e8-add20.jsonl | 五上、八上逐題詳解（12/02） | 各 9 題 |
| e5b-add20.jsonl / e8b-add20.jsonl | 五下、八下逐題詳解（12/02） | 各 9 題 |
| e5b-add21.jsonl / e8b-add21.jsonl | 五下、八下逐題詳解（12/02） | 各 3 題 |
| e5-add20.jsonl / e8-add21.jsonl | 五上、八上逐題詳解（12/02） | 各 3 題 |
| e5b-add22.jsonl / e8b-add22.jsonl | 五下、八下逐題詳解（12/02） | 各 3 題 |
| e5-add21.jsonl / e8-add22.jsonl | 五上、八上逐題詳解（12/02） | 各 3 題 |
| e5b-add23.jsonl / e8b-add23.jsonl | 五下、八下逐題詳解（12/02） | 各 3 題 |
| e5-add22.jsonl / e8-add23.jsonl | 五上、八上逐題詳解（12/02） | 各 3 題 |
| e5b-add24.jsonl / e8b-add24.jsonl | 五下、八下逐題詳解（12/02） | 各 3 題 |
| e5-add23.jsonl / e8-add24.jsonl | 五上、八上逐題詳解（12/02） | 各 3 題 |
| e5b-add25.jsonl / e8b-add25.jsonl | 五下、八下逐題詳解（12/02） | 各 3 題 |
| e5-add24.jsonl / e8-add25.jsonl | 五上、八上逐題詳解（12/02） | 各 3 題 |
| e5b-add26.jsonl / e8b-add26.jsonl | 五下、八下逐題詳解（12/02） | 各 3 題 |
| e5-add25.jsonl / e8-add26.jsonl | 五上、八上逐題詳解（12/02） | 各 3 題 |
| e5b-add27.jsonl / e8b-add27.jsonl | 五下、八下逐題詳解（12/02） | 各 3 題 |
| e5-add26.jsonl / e8-add27.jsonl | 五上、八上逐題詳解（12/02） | 各 3 題 |
| e5b-add28.jsonl / e8b-add28.jsonl | 五下、八下逐題詳解（12/02） | 各 3 題 |
| e5-add27.jsonl / e8-add28.jsonl | 五上、八上逐題詳解（12/02） | 各 3 題 |
| e5b-add29.jsonl / e8b-add29.jsonl | 五下、八下逐題詳解（12/02） | 各 3 題 |
| e5-add28.jsonl / e8-add29.jsonl | 五上、八上逐題詳解（12/02） | 各 3 題 |
| e5b-add30.jsonl / e8b-add30.jsonl | 五下、八下逐題詳解（12/02） | 各 3 題 |
| e5-add29.jsonl / e8-add30.jsonl | 五上、八上逐題詳解（12/02） | 各 3 題 |
| e5-add31.jsonl | 英文五上加題（12/02，每單元 +10 的第一批） | — |
| e5-add32.jsonl | 英文五上加題（12/02，補到每單元 64 題的第二批） | — |
| e5-add33.jsonl | 英文五上加題（12/02，補到每單元 64 題的第三批） | — |
| e5b-add31.jsonl | 英文五下加題（12/02，補到每單元 64 題的第一批） | — |
| e5b-add32.jsonl | 英文五下加題（12/02，補到每單元 64 題的第二批） | — |
| e5b-add33.jsonl | 英文五下加題（12/02，補到每單元 64 題的第三批） | — |
| e8-add31.jsonl | 英文八上加題（12/02，補到每單元 64 題的第一批） | — |
| e8-add32.jsonl | 英文八上加題（12/02，補到每單元 64 題的第二批） | — |
| e8-add33.jsonl | 英文八上加題（12/02，補到每單元 64 題的第三批） | — |
| e8b-add31.jsonl | 英文八下加題（12/02，補到每單元 64 題的第一批） | — |
| e8b-add32.jsonl | 英文八下加題（12/02，補到每單元 64 題的第二批） | — |
| e8b-add33.jsonl | 英文八下加題（12/02，補到每單元 64 題的第三批） | — |
