# GIGANTIDE　湾岸防衛線

**あと3発でバルカンが手に入る。中央の群れを、どこまで引きつける？**

2091年。東京と大阪を舞台に、三つのレーンを守る、一人称の防衛ゲームです。射撃は自動。左右に一歩踏み出すたびに、弾を敵に使うか、増援や新しい武器に使うかを選びます。

[ダウンロード（ZIP）](https://github.com/nejumi/gigantide/archive/refs/heads/main.zip) · [Quest 3S](#quest-3s) · [English](#english) · [素材とライセンス](CREDITS.txt)

![夕暮れの橋に迫る巨神と防衛部隊。GIGANTIDE のタイトル画面](docs/title.jpg)

## PCで遊ぶ

ZIPを展開し、**`dist/index.html`** をWebGL 2対応のブラウザーで開いて「PCで出撃」を選びます。画像も音もこの1ファイルに含まれています。ビルドやアカウント登録は不要です。

## Quest 3S

1. `dist/index.html` を自分で管理するHTTPSの静的サーバーに置き、Questブラウザーでそのページを直接開きます。WebXRには[セキュアな環境](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/xr)が必要です。
2. 床の高さと境界を確認し、左右に一歩ずつ安全に動ける場所を確保します。「出撃設定」で中央から左右への距離を28・45・60 cmから選びます。
3. 「VRで出撃」を選び、中央で正面を向いてAかトリガーを押します。左、中央、右、中央とゆっくり移って、各位置で少し静止すると戦闘開始です。

レーンは開始時の正面を基準に、ヘッドセットの横移動で判定します。首を向けたりスティックを倒したりしても隣の列は撃てません。足の位置は計測しないため、大きく傾いても反応します。無理に身を乗り出さず、違和感があればすぐ中止してください。[Meta Quest 3Sの安全上の注意](https://www.meta.com/ph/legal/quest/health-and-safety-warnings/quest-3s/)

| 操作 | Quest 3S | PC |
| --- | --- | --- |
| レーンを選ぶ | 体ごと横に一歩 | A・D または ←・→ を長押し。離すと中央 |
| 見回す | 頭を動かす | 画面をドラッグ |
| 決定・次の区間へ | A またはトリガー | Space または Enter |
| 一時停止・再開 | B | P |
| 正面を再設定 | 停止中に中央で X | C |
| タイトルへ | Y を長押し | Esc |

## 最初の橋を守るコツ

「レインボーブリッジ」の標準難易度では、左に増援まで10発、右にバルカンまで24発。まず左で仲間を2人増やすと、右の補給も早く開きます。途中で迎撃に戻っても、削った数字はその波の間は残ります。

![補給を開けるか、迫る群れを撃つかを選ぶ三つのレーン](docs/horde.jpg)

- **次の補給を先に見る。** 下段を取ると上段が降りてきます。時間が残っていれば次の品が補充されます。獲得した装備は手元まで飛んできて、光と音で切り替わりを知らせます。戦車を配備すると、補給中も射程内の敵を砲撃してくれます。
- **攻撃の予告を読む。** 巨神が狙った列が赤くなったら、着弾までに安全な列へ。回避に成功すると反撃のチャンスです。
- **次の戦場へ進む。** 巨神を倒したら、初期特典を選んで出撃。東京と大阪の4か所を戦い抜くと、湾岸大橋、ネオン首都高、白嶺ダム、火砕峡谷へ。8つの戦場を繰り返し巡ります。

## 東京と大阪

[国土交通省の3D都市モデルと写真資料](docs/sources.md)をもとに、3本の射線を確保できるよう街並みを再構成しました。

| レインボーブリッジ | 渋谷スクランブル |
| --- | --- |
| ![レインボーブリッジの路上で補給を選ぶ](docs/rainbow.jpg) | ![渋谷の交差点と濡れた横断歩道](docs/crossing.jpg) |
| **東京駅丸の内** | **道頓堀・戎橋** |
| ![丸の内駅舎と広場](docs/station.jpg) | ![戎橋から見た水面と観覧車](docs/canal.jpg) |

## 防衛部隊と感染者

![巨神が迫る橋で増援部隊と迎え撃つ](docs/giant.jpg)

| 増援兵 | 感染者と装甲種 |
| --- | --- |
| ![射撃中の増援兵の背面](docs/squad.jpg) | ![突進する感染者と装甲種](docs/infected.jpg) |

[巨神の頭部を近くで見る](docs/boss.jpg)

画面写真はPCで本作を描画したものです。一部の場面は装備や敵の配置を撮影用に設定しています。ゲームは設定と難易度ごとの自己ベストをブラウザーに保存します。位置履歴やプレイ記録を外部へ送信する機能はありません。

## English

**GIGANTIDE** is a single-player WebXR defense game for Meta Quest 3S and desktop. Step sideways to choose your firing lane. Spend shots on the horde, or use them to unlock a tank before the next wave. The game UI is in Japanese.

- **Desktop** — [Download the ZIP](https://github.com/nejumi/gigantide/archive/refs/heads/main.zip), extract it and open `dist/index.html` in a WebGL 2 browser. Select **PCで出撃**. Hold A or D to move, release to return to center. P pauses the game.
- **Quest** — Serve `dist/index.html` over HTTPS and open it directly in Quest Browser. Check your boundary and clear space on both sides. Choose **VRで出撃**, face forward and press A. Step left, center, right and center, briefly holding each position. B pauses the game. Stop if you feel uncomfortable.

## 開発とテスト

Node.js 22以降とnpmを使用します。配布用HTMLは同梱済みです。変更後は次の手順で再生成できます。

```sh
npm ci
npm test
npm run build
npm run serve
```

開発用サーバーはPC上の [http://127.0.0.1:5378/](http://127.0.0.1:5378/) でゲームだけを配信します。

| コマンド | 確認できること |
| --- | --- |
| `npm run test:browser` | Google ChromeでPC操作と仮想WebXRの姿勢・横移動を検証。実機の快適性や描画速度は測定しません |
| `npm run balance` | 六つの行動パターンを難易度別にシミュレーション |
| `npm run arsenal` | 7種類の主武器を同じ条件で比較 |

戦闘とレーン判定は [src/game.js](src/game.js)、入力とWebXRは [src/main.js](src/main.js)、画面のひな形は [src/shell.html](src/shell.html) です。敵と増援兵のモデルは生成済みです。[tools/forge.py](tools/forge.py) と [tools/sculpt.py](tools/sculpt.py) で再生成する場合のみ、Python、NumPy、SciPy、scikit-image、fast-simplification が必要です。

## 素材と利用条件

タイトル画と一部の画像・音源には生成AIを使っています。[素材の出典](CREDITS.txt)と[同梱ライセンス](licenses/)を参照してください。第三者の素材やライブラリにはそれぞれの利用条件が適用されます。本作独自のコードや素材について、リポジトリ全体を対象とするオープンソースライセンスは設定していません。
