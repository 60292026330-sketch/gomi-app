// ゴミ分別データ（2026年版）
// カテゴリID: burnable / unburnable / can_bottle / pet_bottle / resource / oversized
// 方針:
//   ・似たもの同士は aliases でまとめ、1アイテムで対応
//   ・サイズ・素材など条件でごみ種が変わるものは rules を複数持つ（全パターン表示）

const COLLECTION_SCHEDULES = {
  burnable:   { label: "燃えるゴミ",   color: "red",    schedule: { type: "weekly",   weekdays: [1, 4] } },
  unburnable: { label: "燃えないゴミ", color: "gray",   schedule: { type: "biweekly", weekdays: [5], weeks: [2, 4] } },
  can_bottle: { label: "かん・びん",   color: "green",  schedule: { type: "weekly",   weekdays: [2] } },
  pet_bottle: { label: "ペットボトル", color: "purple", schedule: { type: "weekly",   weekdays: [2] } },
  resource:   { label: "資源ごみ",      color: "blue",   schedule: { type: "weekly",   weekdays: [3] } },
  oversized:  { label: "粗大ごみ",      color: "orange", schedule: { type: "on_request" } },
};

const WASTE_ITEMS = [

  // ════════════════════════════════════════════════════════════
  //  キッチン・調理用品
  // ════════════════════════════════════════════════════════════

  {
    id: "frying-pan",
    name: "フライパン",
    aliases: [
      "ふらいぱん","フライパン","frypan","フライ パン",
      "いためなべ","炒め鍋","フライパン類",
    ],
    rules: [
      { condition: "直径30cm未満", categoryId: "unburnable",
        notes: ["袋に入れて出す", "取っ手が外れる場合は本体と別々に出してもよい"] },
      { condition: "直径30cm以上", categoryId: "oversized",
        notes: ["粗大ごみ受付センターへ事前申し込みが必要"] },
    ],
  },

  {
    id: "pot",
    name: "鍋",
    aliases: [
      "なべ","鍋","pot","ことなべ","圧力鍋","あつりょくなべ",
      "ミルクパン","雪平鍋","ゆきひらなべ","土鍋","どなべ",
      "片手鍋","両手鍋",
    ],
    rules: [
      { condition: "直径30cm未満（金属製）", categoryId: "unburnable",
        notes: ["袋に入れて出す"] },
      { condition: "直径30cm以上（金属製）", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
      { condition: "土鍋（陶磁器製）", categoryId: "unburnable",
        notes: ["燃えないゴミへ", "割れている場合は新聞紙に包み「ワレモノ」と明記"] },
    ],
  },

  {
    id: "chopsticks",
    name: "箸",
    aliases: [
      "はし","箸","わりばし","割り箸","さいばし","菜箸",
      "塗り箸","ぬりばし","マイ箸","まいはし","chopsticks",
    ],
    rules: [
      { condition: "木製・竹製・プラスチック製", categoryId: "burnable",
        notes: ["燃えるゴミで可"] },
      { condition: "金属製（ステンレス箸など）", categoryId: "unburnable",
        notes: ["燃えないゴミへ"] },
    ],
  },

  {
    id: "spoon-fork",
    name: "スプーン・フォーク",
    aliases: [
      "すぷーん","スプーン","ふぉーく","フォーク","スプーンフォーク",
      "スポーク","カトラリー","spoon","fork","cutlery",
    ],
    rules: [
      { condition: "プラスチック製", categoryId: "burnable",   notes: ["燃えるゴミへ"] },
      { condition: "金属製（ステンレス・銀製）", categoryId: "unburnable", notes: ["燃えないゴミへ"] },
    ],
  },

  {
    id: "kitchen-knife",
    name: "包丁・ナイフ",
    aliases: [
      "ほうちょう","包丁","ナイフ","knife","ペティナイフ",
      "牛刀","出刃包丁","デバぼうちょう","パン切り包丁","刃物","はもの",
    ],
    rules: [
      { condition: "", categoryId: "unburnable",
        notes: [
          "新聞紙などに包み「キケン」と明記して出す",
          "必ず紙に包んで袋に入れること",
        ] },
    ],
  },

  {
    id: "scissors",
    name: "はさみ・カッター",
    aliases: [
      "はさみ","ハサミ","鋏","かっとう","カッター","カッターナイフ",
      "scissors","cutter","ペーパーカッター","爪切り","つめきり",
    ],
    rules: [
      { condition: "", categoryId: "unburnable",
        notes: ["刃物なので新聞紙などに包み「キケン」と明記して出す"] },
    ],
  },

  {
    id: "plate-ceramic",
    name: "皿・お椀",
    aliases: [
      "さら","皿","おわん","お椀","ちゃわん","茶碗","どんぶり","丼",
      "bowl","plate","食器","しょっき","取り皿","とりざら",
      "小鉢","こばち","大皿","おおざら",
    ],
    rules: [
      { condition: "陶磁器・ガラス・漆器製", categoryId: "unburnable",
        notes: ["燃えないゴミへ", "割れている場合は新聞紙に包み「ワレモノ」と明記"] },
      { condition: "プラスチック・紙製", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  {
    id: "glass-cup",
    name: "コップ・グラス",
    aliases: [
      "こっぷ","コップ","ぐらす","グラス","マグカップ","まぐかっぷ",
      "湯のみ","ゆのみ","ガラスコップ","ワイングラス","タンブラー",
      "計量カップ","cup","glass","mug",
    ],
    rules: [
      { condition: "ガラス・陶磁器製", categoryId: "unburnable",
        notes: ["燃えないゴミへ", "割れている場合は新聞紙に包み「ワレモノ」と明記"] },
      { condition: "プラスチック製", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  {
    id: "cutting-board",
    name: "まな板",
    aliases: [
      "まないた","まな板","chopping board","cutting board",
    ],
    rules: [
      { condition: "木製・プラスチック製（30cm未満）", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
      { condition: "30cm以上", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "cooking-oil",
    name: "食用油・廃油",
    aliases: [
      "しょくようあぶら","食用油","廃油","はいゆ","サラダ油","てんぷら油",
      "ごま油","オリーブオイル","油","あぶら","oil","cooking oil",
    ],
    rules: [
      { condition: "", categoryId: "burnable",
        notes: [
          "廃油固化剤で固めるか、古新聞に吸わせて燃えるゴミへ",
          "絶対に流しに捨てない",
          "大量の場合はスーパーなどの廃油回収ボックスへ",
        ] },
    ],
  },

  {
    id: "kettle",
    name: "やかん・ポット",
    aliases: [
      "やかん","ヤカン","kettle","ぽっと","ポット","電気ポット",
      "電気ケトル","でんきけとる","保温ポット",
    ],
    rules: [
      { condition: "金属製（30cm未満）", categoryId: "unburnable",
        notes: ["燃えないゴミへ"] },
      { condition: "30cm以上", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
      { condition: "電気ポット・電気ケトル", categoryId: "oversized",
        notes: ["小型家電として区の回収ボックスへ持ち込みも可"] },
    ],
  },

  {
    id: "peeler-opener",
    name: "ピーラー・缶切り",
    aliases: [
      "ぴーらー","ピーラー","かんきり","缶切り","せんぬき","栓抜き",
      "コルクスクリュー","peeler","can opener",
    ],
    rules: [
      { condition: "金属製", categoryId: "unburnable", notes: ["燃えないゴミへ"] },
      { condition: "プラスチック製", categoryId: "burnable", notes: ["燃えるゴミへ"] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  スプレー・危険物・薬品
  // ════════════════════════════════════════════════════════════

  {
    id: "spray-can",
    name: "スプレー缶",
    aliases: [
      "すぷれーかん","スプレー缶","スプレー","spray","エアゾール",
      "カセットボンベ","ガスボンベ","防虫スプレー","ヘアスプレー",
      "制汗スプレー","塗料スプレー",
    ],
    rules: [
      { condition: "", categoryId: "unburnable",
        notes: [
          "中身を必ず使い切ってから出す",
          "穴はあけない",
          "他のゴミと別の袋に入れる",
          "火気のない屋外で残量を確認すること",
        ] },
    ],
  },

  {
    id: "lighter",
    name: "ライター",
    aliases: [
      "らいたー","ライター","lighter","使い捨てライター","チャッカマン",
    ],
    rules: [
      { condition: "", categoryId: "unburnable",
        notes: [
          "中のガスを使い切る",
          "使い切れない場合は風通しのよい屋外でガスを抜く",
          "他のゴミと別の袋に入れる",
        ] },
    ],
  },

  {
    id: "matches",
    name: "マッチ",
    aliases: ["まっち","マッチ","matches"],
    rules: [
      { condition: "", categoryId: "burnable",
        notes: ["燃えるゴミへ（使用済みのものは完全に消火してから）"] },
    ],
  },

  {
    id: "pesticide",
    name: "農薬・殺虫剤",
    aliases: [
      "のうやく","農薬","さっちゅうざい","殺虫剤","除草剤","じょそうざい",
      "消毒薬","しょうどくやく","pesticide","herbicide",
    ],
    rules: [
      { condition: "スプレー缶タイプ", categoryId: "unburnable",
        notes: ["中身を使い切ってからスプレー缶として出す"] },
      { condition: "液体・粉末タイプ", categoryId: "unburnable",
        notes: ["中身が残っている場合は自治体の指示に従う", "容器は燃えないゴミへ"] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  電池・電気・家電
  // ════════════════════════════════════════════════════════════

  {
    id: "battery",
    name: "電池",
    aliases: [
      "でんち","電池","かんでんち","乾電池","battery","単1","単2",
      "単3","単4","単5","アルカリ電池","マンガン電池",
    ],
    rules: [
      { condition: "乾電池（単1〜単5）", categoryId: "unburnable",
        notes: ["透明・半透明の袋に入れて出す"] },
      { condition: "ボタン電池・リチウム電池・充電式電池", categoryId: "unburnable",
        notes: ["販売店・家電量販店の回収ボックスへ（自治体収集不可の場合あり）"] },
    ],
  },

  {
    id: "fluorescent-lamp",
    name: "蛍光灯・電球",
    aliases: [
      "けいこうとう","蛍光灯","けいこうかん","蛍光管","fluorescent",
      "でんきゅう","電球","led","LED電球","LEDライト","白熱電球",
      "はくねつでんきゅう","豆電球",
    ],
    rules: [
      { condition: "蛍光灯・蛍光管", categoryId: "unburnable",
        notes: ["購入時の紙ケースや新聞紙に包んで出す", "割れている場合は「ワレモノ」と明記"] },
      { condition: "LED電球・白熱電球", categoryId: "unburnable",
        notes: ["燃えないゴミへ", "割れないように紙に包む"] },
    ],
  },

  {
    id: "smartphone",
    name: "スマートフォン・携帯電話",
    aliases: [
      "すまほ","スマホ","けいたい","携帯","スマートフォン","携帯電話",
      "smartphone","mobile","iphone","android","タブレット","タブ",
      "iPad","tablet",
    ],
    rules: [
      { condition: "", categoryId: "unburnable",
        notes: [
          "個人情報は必ず事前に消去してから出す",
          "区の小型家電回収ボックスへの持ち込みも可",
          "バッテリー内蔵のため販売店のバッテリー回収を推奨",
        ] },
    ],
  },

  {
    id: "pc",
    name: "パソコン",
    aliases: [
      "ぱそこん","パソコン","PC","pc","ノートパソコン","デスクトップ",
      "laptop","computer","コンピューター",
    ],
    rules: [
      { condition: "", categoryId: "oversized",
        notes: [
          "メーカーの回収サービスまたはPCリサイクルマークを確認",
          "自治体の粗大ごみでは回収できない場合がある",
          "小型家電回収ボックスは対象外のことが多い",
        ] },
    ],
  },

  {
    id: "tv",
    name: "テレビ",
    aliases: [
      "てれび","テレビ","TV","tv","television","テレビジョン",
      "液晶テレビ","プラズマテレビ",
    ],
    rules: [
      { condition: "", categoryId: "oversized",
        notes: [
          "家電リサイクル法の対象品のため粗大ごみでは回収不可",
          "家電量販店・メーカーへ引き取り依頼",
          "または指定取引場所に持ち込む",
        ] },
    ],
  },

  {
    id: "refrigerator",
    name: "冷蔵庫・冷凍庫",
    aliases: [
      "れいぞうこ","冷蔵庫","れいとうこ","冷凍庫","fridge","refrigerator",
      "冷蔵冷凍庫",
    ],
    rules: [
      { condition: "", categoryId: "oversized",
        notes: [
          "家電リサイクル法の対象品のため粗大ごみでは回収不可",
          "家電量販店・メーカーへ引き取り依頼",
        ] },
    ],
  },

  {
    id: "washing-machine",
    name: "洗濯機・乾燥機",
    aliases: [
      "せんたくき","洗濯機","かんそうき","乾燥機","washing machine","dryer",
      "洗濯乾燥機",
    ],
    rules: [
      { condition: "", categoryId: "oversized",
        notes: [
          "家電リサイクル法の対象品のため粗大ごみでは回収不可",
          "家電量販店・メーカーへ引き取り依頼",
        ] },
    ],
  },

  {
    id: "air-conditioner",
    name: "エアコン",
    aliases: [
      "えあこん","エアコン","クーラー","くーらー","air conditioner",
      "冷暖房","エアコンディショナー",
    ],
    rules: [
      { condition: "", categoryId: "oversized",
        notes: [
          "家電リサイクル法の対象品のため粗大ごみでは回収不可",
          "家電量販店・メーカーへ引き取り依頼",
        ] },
    ],
  },

  {
    id: "microwave",
    name: "電子レンジ・オーブン",
    aliases: [
      "でんしれんじ","電子レンジ","オーブン","オーブンレンジ",
      "microwave","oven","トースター","トースター",
    ],
    rules: [
      { condition: "小型（30cm未満）", categoryId: "unburnable",
        notes: ["燃えないゴミへ", "小型家電回収ボックスへの持ち込みも可"] },
      { condition: "大型（30cm以上）", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "vacuum",
    name: "掃除機",
    aliases: [
      "そうじき","掃除機","vacuum","vacuum cleaner","ルンバ","ロボット掃除機",
    ],
    rules: [
      { condition: "", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要", "小型家電回収ボックスへの持ち込みも可（機種による）"] },
    ],
  },

  {
    id: "charger-cable",
    name: "充電器・ケーブル・イヤホン",
    aliases: [
      "じゅうでんき","充電器","ケーブル","いやほん","イヤホン",
      "ヘッドホン","ヘッドフォン","charger","cable","earphone","headphone",
      "USBケーブル","ACアダプター",
    ],
    rules: [
      { condition: "", categoryId: "unburnable",
        notes: [
          "燃えないゴミへ",
          "リチウムイオン電池内蔵のものは取り外してバッテリー回収ボックスへ",
          "区の小型家電回収ボックスへ持ち込みも可",
        ] },
    ],
  },

  {
    id: "watch",
    name: "時計",
    aliases: [
      "とけい","時計","腕時計","うでどけい","置き時計","おきどけい",
      "掛け時計","かけどけい","watch","clock","目覚まし時計","めざましどけい",
    ],
    rules: [
      { condition: "腕時計・置き時計・目覚まし時計（30cm未満）", categoryId: "unburnable",
        notes: ["燃えないゴミへ", "電池は外してから出す（ボタン電池は販売店回収ボックスへ）"] },
      { condition: "掛け時計など30cm以上", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "hair-dryer",
    name: "ドライヤー・ヘアアイロン",
    aliases: [
      "どらいやー","ドライヤー","ヘアアイロン","ヘアドライヤー",
      "hair dryer","hair iron","コテ","くるくるドライヤー",
    ],
    rules: [
      { condition: "", categoryId: "unburnable",
        notes: ["燃えないゴミへ", "小型家電回収ボックスへの持ち込みも可"] },
    ],
  },

  {
    id: "shaver",
    name: "電気シェーバー・電動歯ブラシ",
    aliases: [
      "でんきしぇーばー","電気シェーバー","電気カミソリ","でんどうはぶらし","電動歯ブラシ",
      "shaver","electric razor","electric toothbrush",
    ],
    rules: [
      { condition: "", categoryId: "unburnable",
        notes: [
          "充電式の場合は内蔵バッテリーを取り外してから出す（困難な場合は販売店回収へ）",
          "小型家電回収ボックスへの持ち込みも可",
        ] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  紙類・古紙
  // ════════════════════════════════════════════════════════════

  {
    id: "newspaper",
    name: "新聞紙",
    aliases: [
      "しんぶんし","新聞紙","新聞","newspaper",
    ],
    rules: [
      { condition: "乾いているもの", categoryId: "resource",
        notes: ["紐で十字に縛って資源ごみとして出す"] },
      { condition: "濡れているもの", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  {
    id: "cardboard",
    name: "段ボール",
    aliases: [
      "だんぼーる","段ボール","ダンボール","cardboard","段ボール箱","引越し段ボール",
    ],
    rules: [
      { condition: "乾いているもの", categoryId: "resource",
        notes: ["折りたたんで紐で縛って出す", "ガムテープは剥がさなくてよい"] },
      { condition: "濡れているもの", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  {
    id: "book-magazine",
    name: "本・雑誌・ノート",
    aliases: [
      "ほん","本","ざっし","雑誌","のーと","ノート","きょうかしょ","教科書",
      "まんが","漫画","マンガ","コミック","book","magazine","notebook",
      "パンフレット","カタログ","テキスト",
    ],
    rules: [
      { condition: "汚れていない・濡れていない", categoryId: "resource",
        notes: ["紐で束ねて古紙として出す", "付録のCD・DVD等は外して燃えないゴミへ"] },
      { condition: "濡れている・汚れがひどい", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  {
    id: "paper-box",
    name: "紙箱・紙製容器",
    aliases: [
      "かみばこ","紙箱","かみせいようき","紙製容器","おかしのはこ","お菓子の箱",
      "ティッシュ箱","はこ","箱","paper box","牛乳パック","ぎゅうにゅうぱっく",
    ],
    rules: [
      { condition: "牛乳パック・飲料パック", categoryId: "resource",
        notes: ["洗って乾燥させてから折りたたんで出す", "スーパーの回収ボックスへ持ち込みも可"] },
      { condition: "一般の紙箱（コーティングなし）", categoryId: "resource",
        notes: ["折りたたんで古紙として出す"] },
      { condition: "内側にビニールコーティングされた箱", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  {
    id: "tissue-paper",
    name: "ティッシュ・キッチンペーパー",
    aliases: [
      "てぃっしゅ","ティッシュ","ちりがみ","ちり紙","きっちんぺーぱー",
      "キッチンペーパー","ペーパータオル","tissue","paper towel","トイレットペーパー",
    ],
    rules: [
      { condition: "", categoryId: "burnable",
        notes: ["使用済み・未使用ともに燃えるゴミへ"] },
    ],
  },

  {
    id: "envelope-paper",
    name: "封筒・紙袋",
    aliases: [
      "ふうとう","封筒","かみぶくろ","紙袋","letter","envelope","paper bag",
    ],
    rules: [
      { condition: "窓部分がプラスチックフィルムの封筒", categoryId: "burnable",
        notes: ["プラスチック窓を外せる場合は分けて出す、難しければ燃えるゴミへ"] },
      { condition: "一般的な紙袋・封筒", categoryId: "resource",
        notes: ["古紙として束ねて出す"] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  衣類・布・繊維
  // ════════════════════════════════════════════════════════════

  {
    id: "clothes",
    name: "衣類・洋服",
    aliases: [
      "いるい","衣類","ようふく","洋服","ふく","服","きもの","着物",
      "Tシャツ","てぃーしゃつ","シャツ","ぱんつ","パンツ","ズボン",
      "ジャケット","コート","セーター","ニット","ジーンズ","スカート",
      "ワンピース","clothes","shirt","pants",
    ],
    rules: [
      { condition: "状態がよいもの", categoryId: "resource",
        notes: ["透明・半透明の袋に入れて古着・古布回収として出す", "雨の日は出さない"] },
      { condition: "汚れがひどく再利用不可", categoryId: "burnable",
        notes: ["燃えるゴミとして出す"] },
    ],
  },

  {
    id: "shoes",
    name: "靴・スリッパ・サンダル",
    aliases: [
      "くつ","靴","すりっぱ","スリッパ","さんだる","サンダル","ぶーつ","ブーツ",
      "すにーかー","スニーカー","革靴","かわぐつ","shoe","sneaker","sandal",
      "上履き","うわばき","長靴","ながぐつ",
    ],
    rules: [
      { condition: "革靴・布製・ゴム製（30cm程度まで）", categoryId: "burnable",
        notes: ["燃えるゴミへ（自治体により異なる場合あり）"] },
      { condition: "金属部品が多いブーツなど", categoryId: "unburnable",
        notes: ["燃えないゴミへ"] },
    ],
  },

  {
    id: "bag",
    name: "バッグ・カバン",
    aliases: [
      "ばっぐ","バッグ","かばん","カバン","リュック","りゅっく","トートバッグ",
      "ハンドバッグ","ショルダーバッグ","bag","backpack","purse",
    ],
    rules: [
      { condition: "布製・革製（状態がよいもの）", categoryId: "resource",
        notes: ["古着・古布回収として出す（自治体による）"] },
      { condition: "プラスチック・ビニール製または状態が悪い", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  {
    id: "towel-cloth",
    name: "タオル・布切れ",
    aliases: [
      "たおる","タオル","バスタオル","ふきん","布巾","ぞうきん","雑巾","ぬの","布",
      "シーツ","毛布","もうふ","towel","cloth","ブランケット",
    ],
    rules: [
      { condition: "状態がよいもの", categoryId: "resource",
        notes: ["古着・古布回収として出す", "雨の日は出さない"] },
      { condition: "汚れがひどいもの", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  プラスチック・容器
  // ════════════════════════════════════════════════════════════

  {
    id: "pet-bottle",
    name: "ペットボトル",
    aliases: [
      "ぺっとぼとる","ペットボトル","PETボトル","pet bottle","ペット",
      "飲料ボトル","水ボトル","ジュースボトル",
    ],
    rules: [
      { condition: "", categoryId: "pet_bottle",
        notes: [
          "キャップとラベルを外して別々に出す",
          "中を軽くすすいで汚れを落とす",
          "つぶして出してもよい",
        ] },
    ],
  },

  {
    id: "plastic-bag",
    name: "レジ袋・ビニール袋",
    aliases: [
      "れじぶくろ","レジ袋","びにーるぶくろ","ビニール袋","ぽりぶくろ","ポリ袋",
      "plastic bag","ゴミ袋","ごみ袋","保存袋","ジップロック",
    ],
    rules: [
      { condition: "", categoryId: "burnable",
        notes: ["汚れを落として小さくまとめて出す"] },
    ],
  },

  {
    id: "plastic-container",
    name: "プラスチック容器・タッパー",
    aliases: [
      "ぷらすちっく","プラスチック","たっぱー","タッパー","ほぞんようき","保存容器",
      "ぷらよう","プラ容器","plastic","弁当箱","べんとうばこ",
    ],
    rules: [
      { condition: "", categoryId: "burnable",
        notes: ["中をよく洗い汚れを落としてから出す", "汚れが落ちない場合も燃えるゴミへ"] },
    ],
  },

  {
    id: "styrofoam",
    name: "発泡スチロール",
    aliases: [
      "はっぽうすちろーる","発泡スチロール","styrofoam","トレイ","食品トレイ",
      "しょくひんとれい","梱包材","こんぽうざい",
    ],
    rules: [
      { condition: "食品トレイ（汚れなし）", categoryId: "burnable",
        notes: ["スーパーの店頭回収ボックスへ持ち込みも可"] },
      { condition: "梱包材など（30cm未満）", categoryId: "burnable",
        notes: ["小さく砕いてから袋に入れて燃えるゴミへ"] },
      { condition: "30cm以上の大きな梱包材", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "bubble-wrap",
    name: "プチプチ・緩衝材",
    aliases: [
      "ぷちぷち","プチプチ","かんしょうざい","緩衝材","エアークッション","bubble wrap",
    ],
    rules: [
      { condition: "", categoryId: "burnable",
        notes: ["燃えるゴミへ", "小さくまとめて出す"] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  缶・びん・金属
  // ════════════════════════════════════════════════════════════

  {
    id: "can",
    name: "缶",
    aliases: [
      "かん","缶","アルミ缶","スチール缶","かんづめ","缶詰","飲料缶","のみものかん",
      "ビール缶","ジュース缶","缶コーヒー","can",
    ],
    rules: [
      { condition: "", categoryId: "can_bottle",
        notes: ["中をすすいで汚れを落とす", "つぶさずそのまま出す"] },
    ],
  },

  {
    id: "glass-bottle",
    name: "ガラス瓶",
    aliases: [
      "びん","瓶","ガラスびん","glass bottle","ワインボトル","ビールびん","ビール瓶",
      "醤油びん","調味料瓶","ジャムびん","薬びん",
    ],
    rules: [
      { condition: "", categoryId: "can_bottle",
        notes: [
          "中をすすいで汚れを落とす",
          "金属製のふたは外して缶と一緒に出す",
          "陶磁器製のふたは燃えないゴミへ",
        ] },
    ],
  },

  {
    id: "metal-small",
    name: "小型金属類",
    aliases: [
      "きんぞく","金属","くぎ","釘","ねじ","ネジ","ボルト","スプリング",
      "針金","はりがね","クリップ","metal","スプーン金属",
    ],
    rules: [
      { condition: "30cm未満の小型金属", categoryId: "unburnable",
        notes: ["燃えないゴミへ", "袋に入れて出す"] },
      { condition: "刃物・釘など危険なもの", categoryId: "unburnable",
        notes: ["新聞紙などに包み「キケン」と明記して出す"] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  家具・大型インテリア
  // ════════════════════════════════════════════════════════════

  {
    id: "chair",
    name: "椅子・チェア",
    aliases: [
      "いす","椅子","ちぇあ","チェア","ソファー","ソファ","こしかけ",
      "chair","sofa","stool","スツール","座椅子","ざいす",
    ],
    rules: [
      { condition: "ソファー・大型チェア", categoryId: "oversized",
        notes: ["粗大ごみ受付センターへ事前申し込みが必要"] },
      { condition: "折りたたみ椅子（解体して30cm未満）", categoryId: "unburnable",
        notes: ["燃えないゴミへ（解体可能な場合）"] },
    ],
  },

  {
    id: "desk",
    name: "机・テーブル",
    aliases: [
      "つくえ","机","てーぶる","テーブル","ダイニングテーブル","ローテーブル",
      "コーヒーテーブル","desk","table","勉強机",
    ],
    rules: [
      { condition: "", categoryId: "oversized",
        notes: ["粗大ごみ受付センターへ事前申し込みが必要"] },
    ],
  },

  {
    id: "shelf",
    name: "棚・本棚",
    aliases: [
      "たな","棚","ほんだな","本棚","スチールラック","ラック","キャビネット",
      "カラーボックス","bookshelf","shelf","rack",
    ],
    rules: [
      { condition: "組み立て式で解体して30cm未満にできるもの", categoryId: "unburnable",
        notes: ["金属製は燃えないゴミへ", "木製は燃えるゴミへ"] },
      { condition: "解体できない・30cm以上", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "bed-mattress",
    name: "布団・マットレス・ベッド",
    aliases: [
      "ふとん","布団","まっとれす","マットレス","べっど","ベッド","寝具","しんぐ",
      "毛布","もうふ","枕","まくら","mattress","bed","futon","pillow",
    ],
    rules: [
      { condition: "布団・毛布・枕", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要", "圧縮袋に入れても粗大ごみ扱い"] },
      { condition: "ベッドフレーム・マットレス", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "bicycle",
    name: "自転車",
    aliases: [
      "じてんしゃ","自転車","ちゃりんこ","チャリ","bicycle","bike",
      "電動自転車","こども自転車",
    ],
    rules: [
      { condition: "", categoryId: "oversized",
        notes: [
          "粗大ごみ受付センターへ事前申し込みが必要",
          "防犯登録の抹消を先に行うこと",
        ] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  文具・日用品・雑貨
  // ════════════════════════════════════════════════════════════

  {
    id: "pen",
    name: "ペン・筆記用具",
    aliases: [
      "ぺん","ペン","ぼーるぺん","ボールペン","まーかー","マーカー",
      "えんぴつ","鉛筆","サインペン","蛍光ペン","けいこうぺん",
      "万年筆","まんねんひつ","シャーペン","シャープペンシル",
      "pen","marker","pencil",
    ],
    rules: [
      { condition: "プラスチック・木製軸", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
      { condition: "金属部品が多い（万年筆など）", categoryId: "unburnable",
        notes: ["燃えないゴミへ"] },
    ],
  },

  {
    id: "ruler-stationery",
    name: "定規・文具類",
    aliases: [
      "じょうぎ","定規","ものさし","のり","糊","テープ","セロテープ",
      "stapler","ほちきす","ホチキス","スタプラー","文房具","ぶんぼうぐ",
      "stationery","calculator","でんたく","電卓",
    ],
    rules: [
      { condition: "プラスチック製", categoryId: "burnable",   notes: ["燃えるゴミへ"] },
      { condition: "金属製",         categoryId: "unburnable", notes: ["燃えないゴミへ"] },
      { condition: "電卓（電池内蔵）", categoryId: "unburnable",
        notes: ["電池を取り外してから燃えないゴミへ"] },
    ],
  },

  {
    id: "toy",
    name: "おもちゃ・ぬいぐるみ",
    aliases: [
      "おもちゃ","玩具","がんぐ","ぬいぐるみ","人形","にんぎょう","フィギュア",
      "ブロック","レゴ","toy","stuffed animal","doll","game controller","ゲームコントローラー",
    ],
    rules: [
      { condition: "プラスチック・布製（30cm未満）", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
      { condition: "金属製・電池内蔵（30cm未満）", categoryId: "unburnable",
        notes: ["電池を取り外してから燃えないゴミへ"] },
      { condition: "30cm以上の大型おもちゃ", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "umbrella",
    name: "傘",
    aliases: [
      "かさ","傘","折り畳み傘","おりたたみがさ","長傘","ながかさ","日傘","ひがさ",
      "umbrella","parasol",
    ],
    rules: [
      { condition: "折り畳み傘・長さ100cm未満", categoryId: "unburnable",
        notes: ["袋から出してそのまま出す"] },
      { condition: "長さ100cm以上の大型傘", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "mirror",
    name: "鏡",
    aliases: [
      "かがみ","鏡","コンパクトミラー","手鏡","てかがみ","全身鏡","姿見","すがたみ",
      "mirror",
    ],
    rules: [
      { condition: "30cm未満", categoryId: "unburnable",
        notes: ["新聞紙などに包み「ワレモノ」と明記して出す"] },
      { condition: "30cm以上", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "cd-dvd",
    name: "CD・DVD・ゲームソフト",
    aliases: [
      "CD","DVD","BD","ブルーレイ","disc","ディスク","ゲームソフト","ゲームディスク",
      "cd","dvd","blu-ray",
    ],
    rules: [
      { condition: "", categoryId: "unburnable",
        notes: [
          "ケースは外して燃えないゴミへ",
          "個人情報が入っている場合は必ずデータを消去してから",
        ] },
    ],
  },

  {
    id: "cosmetics",
    name: "化粧品・スキンケア",
    aliases: [
      "けしょうひん","化粧品","すきんけあ","スキンケア","にゅうえき","乳液",
      "けしょうすい","化粧水","くちべに","口紅","こすめ","コスメ",
      "ファンデーション","マスカラ","アイシャドウ","cosmetic","makeup",
    ],
    rules: [
      { condition: "プラスチック容器", categoryId: "burnable",
        notes: ["中身を使い切るか拭き取ってから燃えるゴミへ"] },
      { condition: "ガラス瓶入り", categoryId: "can_bottle",
        notes: ["中身をすすいでかん・びんとして出す"] },
      { condition: "スプレータイプ", categoryId: "unburnable",
        notes: ["中身を使い切ってからスプレー缶として出す"] },
    ],
  },

  {
    id: "toothbrush",
    name: "歯ブラシ",
    aliases: [
      "はぶらし","歯ブラシ","toothbrush","デンタルフロス","歯磨き粉チューブ",
    ],
    rules: [
      { condition: "プラスチック製歯ブラシ", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
      { condition: "歯磨き粉チューブ", categoryId: "burnable",
        notes: ["燃えるゴミへ（内側をすすぐとなお良い）"] },
    ],
  },

  {
    id: "plant-pot",
    name: "植木鉢・プランター",
    aliases: [
      "うえきばち","植木鉢","ぷらんたー","プランター","plant pot","鉢","はち",
      "ガーデニング用品",
    ],
    rules: [
      { condition: "プラスチック製（30cm未満）", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
      { condition: "陶器・テラコッタ製", categoryId: "unburnable",
        notes: ["燃えないゴミへ", "割れている場合は新聞紙に包む"] },
      { condition: "30cm以上", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "rubber-eraser",
    name: "輪ゴム・消しゴム・ゴム製品",
    aliases: [
      "わごむ","輪ゴム","けしごむ","消しゴム","ゴム","rubber","eraser",
      "ゴム手袋","ゴムバンド",
    ],
    rules: [
      { condition: "", categoryId: "burnable", notes: ["燃えるゴミへ"] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  洗面・浴室・衛生用品
  // ════════════════════════════════════════════════════════════

  {
    id: "shampoo-bottle",
    name: "シャンプー・洗剤容器",
    aliases: [
      "しゃんぷー","シャンプー","りんす","リンス","コンディショナー",
      "せんざい","洗剤","ボディソープ","洗い流しポンプ","詰め替えパック",
      "shampoo","conditioner","detergent",
    ],
    rules: [
      { condition: "プラスチックボトル", categoryId: "burnable",
        notes: ["中身をすすぎ洗いしてから燃えるゴミへ"] },
      { condition: "詰め替えパック（ラミネートパウチ）", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  {
    id: "razor",
    name: "カミソリ・髭剃り",
    aliases: [
      "かみそり","カミソリ","ひげそり","髭剃り","razor","シェーバー",
      "替え刃","かえば",
    ],
    rules: [
      { condition: "使い捨てカミソリ", categoryId: "unburnable",
        notes: ["刃物なので新聞紙などに包み「キケン」と明記して出す"] },
      { condition: "替え刃", categoryId: "unburnable",
        notes: ["新聞紙などに包み「キケン」と明記して出す"] },
    ],
  },

  {
    id: "diaper",
    name: "おむつ・生理用品",
    aliases: [
      "おむつ","オムツ","尿漏れパッド","生理用品","せいりようひん",
      "ナプキン","タンポン","diaper","sanitary napkin",
    ],
    rules: [
      { condition: "", categoryId: "burnable",
        notes: ["汚物を拭き取ってから袋に入れて燃えるゴミへ"] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  食材・食品残渣
  // ════════════════════════════════════════════════════════════

  {
    id: "food-waste",
    name: "生ごみ・食べ残し",
    aliases: [
      "なまごみ","生ごみ","たべのこし","食べ残し","food waste","生鮮ごみ",
      "野菜くず","やさいくず","果物の皮","くだもののかわ",
    ],
    rules: [
      { condition: "", categoryId: "burnable",
        notes: ["水を切ってから袋に入れて燃えるゴミへ", "水気が多いほど重くなるので注意"] },
    ],
  },

  {
    id: "eggshell",
    name: "卵の殻・貝殻",
    aliases: [
      "たまごのから","卵の殻","かいがら","貝殻","eggshell","shell",
    ],
    rules: [
      { condition: "", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  // ════════════════════════════════════════════════════════════
  //  その他・特殊
  // ════════════════════════════════════════════════════════════

  {
    id: "soil-sand",
    name: "土・砂・石",
    aliases: [
      "つち","土","すな","砂","いし","石","soil","sand","プランターの土",
      "garden soil","砂利","じゃり",
    ],
    rules: [
      { condition: "", categoryId: "oversized",
        notes: [
          "多くの自治体では収集不可",
          "専門の廃棄物処理業者へ依頼するか購入店に引き取り相談",
          "プランターの土は購入店へ返却可能な場合あり",
        ] },
    ],
  },

  {
    id: "battery-charger",
    name: "充電器・ケーブル",
    aliases: [
      "じゅうでんき","充電器","けーぶる","ケーブル","いやほん","イヤホン",
      "ヘッドホン","ヘッドフォン","charger","cable","earphone","headphone",
      "USBケーブル","ACアダプター","電源コード",
    ],
    rules: [
      { condition: "", categoryId: "unburnable",
        notes: [
          "燃えないゴミへ",
          "小型家電回収ボックスへ持ち込みも可",
        ] },
    ],
  },

  {
    id: "cd-record",
    name: "レコード・カセットテープ",
    aliases: [
      "れこーど","レコード","かせっとてーぷ","カセットテープ","ビデオテープ",
      "record","cassette tape","VHS",
    ],
    rules: [
      { condition: "", categoryId: "burnable",
        notes: ["燃えるゴミへ（プラスチック・磁気テープ素材のため）"] },
    ],
  },

  {
    id: "glasses",
    name: "眼鏡・サングラス",
    aliases: [
      "めがね","眼鏡","サングラス","すんぐらす","メガネ","glasses","sunglasses",
      "コンタクトレンズ","コンタクト",
    ],
    rules: [
      { condition: "プラスチックフレーム眼鏡", categoryId: "burnable",
        notes: ["燃えるゴミへ", "寄付・リサイクルに出すことも可（JICA等）"] },
      { condition: "金属フレーム眼鏡", categoryId: "unburnable",
        notes: ["燃えないゴミへ"] },
      { condition: "コンタクトレンズ（使い捨て）", categoryId: "burnable",
        notes: ["燃えるゴミへ", "専用回収ボックス（コンタクト店）への持ち込みも可"] },
    ],
  },

  {
    id: "umbrella-stand",
    name: "傘立て",
    aliases: ["かさたて","傘立て","umbrella stand"],
    rules: [
      { condition: "プラスチック製（30cm未満）", categoryId: "burnable",   notes: ["燃えるゴミへ"] },
      { condition: "金属製（30cm未満）",          categoryId: "unburnable", notes: ["燃えないゴミへ"] },
      { condition: "30cm以上",                    categoryId: "oversized",  notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

  {
    id: "fan",
    name: "扇風機・サーキュレーター",
    aliases: [
      "せんぷうき","扇風機","さーきゅれーたー","サーキュレーター","fan","扇子","うちわ",
    ],
    rules: [
      { condition: "扇風機・サーキュレーター", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
      { condition: "扇子・うちわ", categoryId: "burnable",
        notes: ["燃えるゴミへ"] },
    ],
  },

  {
    id: "heater",
    name: "ストーブ・ヒーター",
    aliases: [
      "すとーぶ","ストーブ","ひーたー","ヒーター","電気ストーブ","石油ストーブ",
      "heater","stove","電気ヒーター",
    ],
    rules: [
      { condition: "石油ストーブ（灯油を完全に抜いてから）", categoryId: "oversized",
        notes: ["必ず灯油を完全に使い切るか抜いてから出す", "粗大ごみとして申し込みが必要"] },
      { condition: "電気ストーブ・電気ヒーター", categoryId: "oversized",
        notes: ["粗大ごみとして申し込みが必要"] },
    ],
  },

];

// グローバルに公開
window.WASTE_DATA = { COLLECTION_SCHEDULES, WASTE_ITEMS };
