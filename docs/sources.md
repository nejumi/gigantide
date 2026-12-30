# GIGANTIDE の街とキャラクター

## 都市の形状

[国土交通省 Project PLATEAU](https://www.mlit.go.jp/plateau/open-data/) の3D都市モデル（2025年度）から、戦場周辺の形状を取り出しました。データの出典と利用条件は [CREDITS.txt](../CREDITS.txt) とゲーム内のクレジットに記載しています。[PLATEAU のサイトポリシー](https://www.mlit.go.jp/plateau/site-policy/) に基づき、利用した都市データには [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) が適用されます。

| 戦場 | 使用した都市データ | ゲーム用の編集 |
| --- | --- | --- |
| レインボーブリッジ | [港区](https://www.geospatial.jp/ckan/dataset/plateau-13103-minato-ku-2025)の橋梁と建築物 | 橋の形状と遠方の建築物を簡略化し、射線に合わせて配置 |
| 渋谷スクランブル | [渋谷区](https://www.geospatial.jp/ckan/dataset/plateau-13113-shibuya-ku-2025)の建築物 | 交差点に合わせて道路や信号、街頭の看板を制作 |
| 東京駅丸の内 | [千代田区](https://www.geospatial.jp/ckan/dataset/plateau-13101-chiyoda-ku-2025)の建築物 | 広場、駅舎の壁面、街路樹を制作 |
| 道頓堀・戎橋 | [大阪市](https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025)中央区の建築物 | 戎橋や水路、観覧車、遊覧船を制作 |

座標変換、面の削減、距離の圧縮、位置と縮尺の調整を行った架空の戦場です。実際の地理や建物とは異なります。自治体による制作・監修ではありません。

## 写真資料

街の外壁は、以下の Wikimedia Commons の [CC0](https://creativecommons.org/publicdomain/zero/1.0/) 写真を参考に OpenAI の画像生成を使って制作しました。配布物に含めたのはゲーム用のテクスチャです。元の写真や現地の広告画像は含めていません。

### 渋谷スクランブル交差点

- [The front of Shibuya Station Crossing 20211126 01.jpg](https://commons.wikimedia.org/wiki/File:The_front_of_Shibuya_Station_Crossing_20211126_01.jpg)
- [Tokyo crosswalk (Unsplash Hhcn6yy3Uo8).jpg](https://commons.wikimedia.org/wiki/File:Tokyo_crosswalk_%28Unsplash_Hhcn6yy3Uo8%29.jpg)
- [Shibuya crossing north east 2019-01-05.jpg](https://commons.wikimedia.org/wiki/File:Shibuya_crossing_north_east_2019-01-05.jpg)

### 東京駅丸の内駅舎

- [Exterior - Tokyo Station Marunouchi Building - DSC09855.JPG](https://commons.wikimedia.org/wiki/File:Exterior_-_Tokyo_Station_Marunouchi_Building_-_DSC09855.JPG)
- [Exterior - Tokyo Station Marunouchi Building - DSC09850.JPG](https://commons.wikimedia.org/wiki/File:Exterior_-_Tokyo_Station_Marunouchi_Building_-_DSC09850.JPG)
- [Exterior - Tokyo Station Marunouchi Building - DSC09896.JPG](https://commons.wikimedia.org/wiki/File:Exterior_-_Tokyo_Station_Marunouchi_Building_-_DSC09896.JPG)

### 道頓堀・戎橋

- [Osaka Dotonbori yoru 01.jpg](https://commons.wikimedia.org/wiki/File:Osaka_Dotonbori_yoru_01.jpg)
- [Dotonbori, Osaka, Japan (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Dotonbori%2C_Osaka%2C_Japan_%28Unsplash%29.jpg)
- [Dotonbori, Osaka - DSC05719.JPG](https://commons.wikimedia.org/wiki/File:Dotonbori%2C_Osaka_-_DSC05719.JPG)

## 登場人物

増援兵、感染者と巨神の頭部は [造形スクリプト](../tools/sculpt.py) で、体積を持つ形状から三角形のメッシュを生成しています。本作用に生成した複数方向の画像から、頂点ごとに側面と正面・背面のどこを使うかを計算し、モデルが動いても表面がずれないようにしています。近距離と遠距離で使うメッシュを切り替えます。制作時に他社のゲームの画像やキャラクターモデルを取り込んでいません。
