# 數學原創題庫的來源檔（一冊一個 jsonl）

一行一題 JSON，`id` 隨便給（`x1`、`x2`…），重建時由 `--renumber m` 統一編號。
檔案順序＝年級順序，改動某一冊不會影響其他冊的內容，但會讓其後所有題的 id 位移。

| 檔案 | 冊 | 單元數 |
| --- | --- | --- |
| m1.jsonl / m1b.jsonl | 一上 / 一下 | 9 / 9 |
| m2.jsonl / m2b.jsonl | 二上 / 二下 | 9 / 9 |
| m3.jsonl / m3b.jsonl | 三上 / 三下 | 9 / 9 |
| m4.jsonl / m4b.jsonl | 四上 / 四下 | 9 / 9 |
| m5.jsonl | 五上 | 9（由原 7 單元 126 題重新歸單元而來） |
| m5b.jsonl | 五下 | 9 |
| m6.jsonl / m6b.jsonl | 六上 / 六下 | 9 / 9 |
| m7…m12b.jsonl | 七上～十二下 | 各 9 |
| m5-add1 / m5-add2.jsonl | 五上加題（2026-08-20，補到每單元 24 題） | — |
| m5b-add1 / m5b-add2.jsonl | 五下加題（2026-08-21，補到每單元 24 題） | — |
| m6-add1 / m6-add2.jsonl | 六上加題（2026-08-21，補到每單元 24 題） | — |
| m6b-add1 / m6b-add2.jsonl | 六下加題（2026-08-21，補到每單元 24 題） | — |
| m3-add1 / m3-add2 / m3-add3.jsonl | 三上加題（2026-08-21，補到每單元 24 題） | — |
| m3b-add1 / m3b-add2 / m3b-add3.jsonl | 三下加題（2026-08-21，補到每單元 24 題） | — |
| m2-add1 / m2-add2 / m2-add3.jsonl | 二上加題（2026-08-21，補到每單元 24 題） | — |
| m2b-add1 / m2b-add2 / m2b-add3.jsonl | 二下加題（2026-08-21，補到每單元 24 題） | — |
| m1-add1 / m1-add2 / m1-add3.jsonl | 一上加題（2026-08-21，補到每單元 24 題） | — |
| m1b-add1 / m1b-add2 / m1b-add3.jsonl | 一下加題（2026-08-21，補到每單元 24 題） | — |
| m10-add1 / m10-add2 / m10-add3.jsonl | 十上加題（2026-08-21，補到每單元 24 題） | — |
| m10b-add1 / m10b-add2 / m10b-add3.jsonl | 十下加題（2026-08-21，補到每單元 24 題） | — |
| m11-add1 / m11-add2 / m11-add3.jsonl | 十一上加題（2026-08-21，補到每單元 24 題） | — |
| m11b-add1 / m11b-add2 / m11b-add3.jsonl | 十一下加題（2026-08-21，補到每單元 24 題） | — |
| m12-add1 / m12-add2 / m12-add3.jsonl | 十二上加題（2026-08-21，補到每單元 24 題） | — |
| m12b-add1 / m12b-add2 / m12b-add3.jsonl | 十二下加題（2026-08-21，補到每單元 24 題） | — |
| m7-add3.jsonl | 七上加題（2026-08-25，補到每單元 32 題） | — |
| m7b-add3.jsonl | 七下加題（2026-08-25，補到每單元 32 題） | — |
| m8-add3.jsonl | 八上加題（2026-08-26，補到每單元 32 題） | — |
| m8b-add3.jsonl | 八下加題（2026-08-26，補到每單元 32 題） | — |
| m9-add3.jsonl | 九上加題（2026-08-26，補到每單元 32 題） | — |
| m9b-add3.jsonl | 九下加題（2026-08-26，補到每單元 32 題） | — |
| m10-add4.jsonl | 十上加題（2026-08-26，補到每單元 32 題） | — |
| m10b-add4.jsonl | 十下加題（2026-08-26，補到每單元 32 題） | — |
| m11-add4.jsonl | 十一上加題（2026-08-26，補到每單元 32 題） | — |
| m11b-add4.jsonl | 十一下加題（2026-08-26，補到每單元 32 題） | — |
| m12-add4.jsonl | 十二上加題（2026-08-26，補到每單元 32 題） | — |
| m12b-add4.jsonl | 十二下加題（2026-08-26，補到每單元 32 題） | — |
| m1-add4.jsonl | 一上加題（2026-08-26，補到每單元 32 題） | — |
| m1b-add4.jsonl | 一下加題（2026-08-26，補到每單元 32 題） | — |
| m2-add4.jsonl | 二上加題（2026-08-26，補到每單元 32 題） | — |
| m2b-add4.jsonl | 二下加題（2026-08-26，補到每單元 32 題） | — |
| m3-add4.jsonl | 三上加題（2026-08-26，補到每單元 32 題） | — |
| m3b-add4.jsonl | 三下加題（2026-08-26，補到每單元 32 題） | — |
| m4-add3.jsonl | 四上加題（2026-08-26，補到每單元 32 題） | — |
| m4b-add3.jsonl | 四下加題（2026-08-26，補到每單元 32 題） | — |
| m5-add3.jsonl | 五上加題（2026-08-26，補到每單元 32 題） | — |
| m5b-add3.jsonl | 五下加題（2026-08-26，補到每單元 32 題） | — |
| m6-add3.jsonl | 六上加題（2026-08-26，補到每單元 32 題） | — |
| m6b-add3.jsonl | 六下加題（2026-08-26，補到每單元 32 題） | — |
| m5-add4.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add4.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add4.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add4.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add5.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add5.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add5.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add5.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add6.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add6.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add6.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add6.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add7.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add7.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add7.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add7.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add8.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add8.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add8.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add8.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add9.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add9.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add9.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add9.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add10.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add10.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add10.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add10.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add11.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add11.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add11.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add11.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add12.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add12.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add12.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add12.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add13.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add13.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add13.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add13.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add14.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add14.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add14.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add14.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add15.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add15.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add15.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add15.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add16.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add16.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add16.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add16.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add17.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add17.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add17.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add17.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add18.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add18.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add18.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add18.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add19.jsonl | 五上逐題詳解（12/01） | 9 題 |
| m8-add19.jsonl | 八上逐題詳解（12/01） | 9 題 |
| m5b-add19.jsonl | 五下逐題詳解（12/01） | 9 題 |
| m8b-add19.jsonl | 八下逐題詳解（12/01） | 9 題 |
| m5-add20.jsonl / m8-add20.jsonl | 五上、八上逐題詳解（12/02） | 各 9 題 |
| m5b-add20.jsonl / m8b-add20.jsonl | 五下、八下逐題詳解（12/02） | 各 9 題 |
| m5-add31.jsonl | 五上加題（12/02，第1–3單元各 10 題，共 30 題） | — |
| m5-add32.jsonl | 五上加題（12/02，第4–6單元各 10 題，共 30 題） | — |
| m5-add33.jsonl | 五上加題（12/02，第7–9單元各 10 題，共 30 題） | — |
| m5b-add31.jsonl | 五下 第1–3單元加題 32 題（分數乘除、小數除法） | — |
| m5b-add32.jsonl | 五下 第4–6單元加題 25 題（比率與百分率、折扣、體積容積） | — |
| m5b-add33.jsonl | 五下 第7–9單元加題 36 題（表面積、線對稱、時間與速率） | — |
| m8-add31.jsonl | 八上 第1–3單元加題 30 題（乘法公式、多項式運算、因式分解一） | — |
| m8-add32.jsonl | 八上 第4–6單元加題 31 題（因式分解二、平方根與根式、畢氏定理） | — |
| m8-add33.jsonl | 八上 第5、7–9單元加題 29 題（根式、一元二次方程式、統計），八上補滿 576 | — |
| m8b-add31.jsonl | 八下 第1–3單元加題 29 題（等差數列、等差級數、生活中的規律） | — |
| m8b-add32.jsonl | 八下 第3–6單元加題 33 題（規律、三角形性質、全等、平行線） | — |
| m8b-add33.jsonl | 八下 第7–9單元加題 31 題（平行四邊形、特殊四邊形、幾何證明入門） | — |

重建：

```bash
MF=tools/tikuconv/math
node tools/tikuconv/build-bank.js math js/data/math.js $MF/header.txt --renumber m \
  $MF/m1.jsonl $MF/m1b.jsonl \
  $MF/m2.jsonl $MF/m2b.jsonl \
  $MF/m3.jsonl $MF/m3b.jsonl \
  $MF/m4.jsonl $MF/m4b.jsonl \
  $MF/m5.jsonl $MF/m5b.jsonl \
  $MF/m6.jsonl $MF/m6b.jsonl \
  $MF/m7.jsonl $MF/m7b.jsonl \
  $MF/m8.jsonl $MF/m8b.jsonl \
  $MF/m9.jsonl $MF/m9b.jsonl \
  $MF/m10.jsonl $MF/m10b.jsonl \
  $MF/m11.jsonl $MF/m11b.jsonl \
  $MF/m12.jsonl $MF/m12b.jsonl \
  $MF/m5-add1.jsonl \
  $MF/m5-add2.jsonl \
  $MF/m5b-add1.jsonl \
  $MF/m5b-add2.jsonl \
  $MF/m6-add1.jsonl \
  $MF/m6-add2.jsonl \
  $MF/m6b-add1.jsonl \
  $MF/m6b-add2.jsonl \
  $MF/m7-add1.jsonl \
  $MF/m7-add2.jsonl \
  $MF/m7b-add1.jsonl \
  $MF/m7b-add2.jsonl \
  $MF/m8-add1.jsonl \
  $MF/m8-add2.jsonl \
  $MF/m8b-add1.jsonl \
  $MF/m8b-add2.jsonl \
  $MF/m9-add1.jsonl \
  $MF/m9-add2.jsonl \
  $MF/m9b-add1.jsonl \
  $MF/m9b-add2.jsonl \
  $MF/m4-add1.jsonl \
  $MF/m4-add2.jsonl \
  $MF/m4b-add1.jsonl \
  $MF/m4b-add2.jsonl \
  $MF/m3-add1.jsonl \
  $MF/m3-add2.jsonl \
  $MF/m3-add3.jsonl \
  $MF/m3b-add1.jsonl \
  $MF/m3b-add2.jsonl \
  $MF/m3b-add3.jsonl \
  $MF/m2-add1.jsonl \
  $MF/m2-add2.jsonl \
  $MF/m2-add3.jsonl \
  $MF/m2b-add1.jsonl \
  $MF/m2b-add2.jsonl \
  $MF/m2b-add3.jsonl \
  $MF/m1-add1.jsonl \
  $MF/m1-add2.jsonl \
  $MF/m1-add3.jsonl \
  $MF/m1-add4.jsonl \
  $MF/m1b-add1.jsonl \
  $MF/m1b-add2.jsonl \
  $MF/m1b-add3.jsonl \
  $MF/m1b-add4.jsonl \
  $MF/m2-add4.jsonl \
  $MF/m2b-add4.jsonl \
  $MF/m3-add4.jsonl \
  $MF/m3b-add4.jsonl \
  $MF/m4-add3.jsonl \
  $MF/m4b-add3.jsonl \
  $MF/m5-add3.jsonl \
  $MF/m5b-add3.jsonl \
  $MF/m6-add3.jsonl \
  $MF/m6b-add3.jsonl \
  $MF/m10-add1.jsonl \
  $MF/m10-add2.jsonl \
  $MF/m10-add3.jsonl \
  $MF/m10b-add1.jsonl \
  $MF/m10b-add2.jsonl \
  $MF/m10b-add3.jsonl \
  $MF/m11-add1.jsonl \
  $MF/m11-add2.jsonl \
  $MF/m11-add3.jsonl \
  $MF/m11b-add1.jsonl \
  $MF/m11b-add2.jsonl \
  $MF/m11b-add3.jsonl \
  $MF/m12-add1.jsonl \
  $MF/m12-add2.jsonl \
  $MF/m12-add3.jsonl \
  $MF/m12b-add1.jsonl \
  $MF/m12b-add2.jsonl \
  $MF/m12b-add3.jsonl \
  $MF/m7-add3.jsonl \
  $MF/m7b-add3.jsonl \
  $MF/m8-add3.jsonl \
  $MF/m8b-add3.jsonl \
  $MF/m9-add3.jsonl \
  $MF/m9b-add3.jsonl \
  $MF/m10-add4.jsonl \
  $MF/m10b-add4.jsonl \
  $MF/m11-add4.jsonl \
  $MF/m11b-add4.jsonl \
  $MF/m12-add4.jsonl \
  $MF/m12b-add4.jsonl \
  $MF/m5-add4.jsonl \
  $MF/m8-add4.jsonl \
  $MF/m5b-add4.jsonl \
  $MF/m8b-add4.jsonl \
  $MF/m5-add5.jsonl \
  $MF/m8-add5.jsonl \
  $MF/m5b-add5.jsonl \
  $MF/m8b-add5.jsonl \
  $MF/m5-add6.jsonl \
  $MF/m8-add6.jsonl \
  $MF/m5b-add6.jsonl \
  $MF/m8b-add6.jsonl \
  $MF/m5-add7.jsonl \
  $MF/m8-add7.jsonl \
  $MF/m5b-add7.jsonl \
  $MF/m8b-add7.jsonl \
  $MF/m5-add8.jsonl \
  $MF/m8-add8.jsonl \
  $MF/m5b-add8.jsonl \
  $MF/m8b-add8.jsonl \
  $MF/m5-add9.jsonl \
  $MF/m8-add9.jsonl \
  $MF/m5b-add9.jsonl \
  $MF/m8b-add9.jsonl \
  $MF/m5-add10.jsonl \
  $MF/m8-add10.jsonl \
  $MF/m5b-add10.jsonl \
  $MF/m8b-add10.jsonl \
  $MF/m5-add11.jsonl \
  $MF/m8-add11.jsonl \
  $MF/m5b-add11.jsonl \
  $MF/m8b-add11.jsonl \
  $MF/m5-add12.jsonl \
  $MF/m8-add12.jsonl \
  $MF/m5b-add12.jsonl \
  $MF/m8b-add12.jsonl \
  $MF/m5-add13.jsonl \
  $MF/m8-add13.jsonl \
  $MF/m5b-add13.jsonl \
  $MF/m8b-add13.jsonl \
  $MF/m5-add14.jsonl \
  $MF/m8-add14.jsonl \
  $MF/m5b-add14.jsonl \
  $MF/m8b-add14.jsonl \
  $MF/m5-add15.jsonl \
  $MF/m8-add15.jsonl \
  $MF/m5b-add15.jsonl \
  $MF/m8b-add15.jsonl \
  $MF/m5-add16.jsonl \
  $MF/m8-add16.jsonl \
  $MF/m5b-add16.jsonl \
  $MF/m8b-add16.jsonl \
  $MF/m5-add17.jsonl \
  $MF/m8-add17.jsonl \
  $MF/m5b-add17.jsonl \
  $MF/m8b-add17.jsonl \
  $MF/m5-add18.jsonl \
  $MF/m8-add18.jsonl \
  $MF/m5b-add18.jsonl \
  $MF/m8b-add18.jsonl \
  $MF/m5-add19.jsonl \
  $MF/m8-add19.jsonl \
  $MF/m5b-add19.jsonl \
  $MF/m8b-add19.jsonl \
  $MF/m5-add20.jsonl \
  $MF/m8-add20.jsonl \
  $MF/m5b-add20.jsonl \
  $MF/m8b-add20.jsonl \
  $MF/m-recover-ae9dd433.jsonl \
  $MF/m5b-add21.jsonl \
  $MF/m8b-add21.jsonl \
  $MF/m5-add21.jsonl \
  $MF/m8-add21.jsonl \
  $MF/m5b-add22.jsonl \
  $MF/m8b-add22.jsonl \
  $MF/m5-add22.jsonl \
  $MF/m8-add22.jsonl \
  $MF/m5b-add23.jsonl \
  $MF/m8b-add23.jsonl \
  $MF/m5-add23.jsonl \
  $MF/m8-add23.jsonl \
  $MF/m5b-add24.jsonl \
  $MF/m8b-add24.jsonl \
  $MF/m5-add24.jsonl \
  $MF/m8-add24.jsonl \
  $MF/m5b-add25.jsonl \
  $MF/m8b-add25.jsonl \
  $MF/m5-add25.jsonl \
  $MF/m8-add25.jsonl \
  $MF/m5b-add26.jsonl \
  $MF/m8b-add26.jsonl \
  $MF/m5-add26.jsonl \
  $MF/m8-add26.jsonl \
  $MF/m5b-add27.jsonl \
  $MF/m8b-add27.jsonl \
  $MF/m5-add27.jsonl \
  $MF/m8-add27.jsonl \
  $MF/m5b-add28.jsonl \
  $MF/m8b-add28.jsonl \
  $MF/m5-add28.jsonl \
  $MF/m8-add28.jsonl \
  $MF/m5b-add29.jsonl \
  $MF/m8b-add29.jsonl \
  $MF/m5-add29.jsonl \
  $MF/m8-add29.jsonl \
  $MF/m5b-add30.jsonl \
  $MF/m8b-add30.jsonl \
  $MF/m5-add30.jsonl \
  $MF/m8-add30.jsonl \
  $MF/m5-add31.jsonl \
  $MF/m5-add32.jsonl \
  $MF/m5-add33.jsonl \
  $MF/m5b-add31.jsonl \
  $MF/m5b-add32.jsonl \
  $MF/m5b-add33.jsonl \
  $MF/m8-add31.jsonl \
  $MF/m8-add32.jsonl \
  $MF/m8-add33.jsonl \
  $MF/m8b-add31.jsonl \
  $MF/m8b-add32.jsonl \
  $MF/m8b-add33.jsonl
node test/test.js
```

⛔ 24 冊一個都不能漏（漏掉的冊會整批消失）。重建後先看 build-bank 印出的分冊統計
（應為 24 冊、目前 3456 題），再 `git diff --stat` 確認只有新增沒有大量刪除，然後才 commit。

build-bank.js 會順便報：每冊的題數與單元數（不足 9 單元會標 ⚠）、答案位置分布、
id 重複、完全重複題。撰寫規格見 `PROGRESS.md`（一冊 9 單元 = 3 段考 × 3 單元）。
