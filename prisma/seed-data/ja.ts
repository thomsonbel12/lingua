import { type LanguageSeed, single, multi, tf, fill, w } from "./types";

export const ja: LanguageSeed = {
  code: "ja",
  vocab: [
    {
      title: "Tiếng Nhật N5: Chào hỏi và câu giao tiếp cơ bản",
      body: "20 câu chào hỏi và cụm từ giao tiếp hằng ngày mà người mới học tiếng Nhật (JLPT N5) cần biết. Mỗi mục có cách đọc bằng chữ La-tinh và một câu ví dụ.",
      words: [
        w("おはようございます", "ohayou gozaimasu", "Chào buổi sáng (lịch sự)", "おはようございます、田中さん。 — Chào buổi sáng, anh Tanaka."),
        w("こんにちは", "konnichiwa", "Xin chào (ban ngày)", "こんにちは、お元気ですか。 — Xin chào, bạn khỏe không?"),
        w("こんばんは", "konbanwa", "Chào buổi tối", "こんばんは、いい天気ですね。 — Chào buổi tối, thời tiết đẹp nhỉ."),
        w("おやすみなさい", "oyasuminasai", "Chúc ngủ ngon", "おやすみなさい、また明日。 — Chúc ngủ ngon, hẹn mai gặp lại."),
        w("ありがとうございます", "arigatou gozaimasu", "Cảm ơn (lịch sự)", "手伝ってくれて、ありがとうございます。 — Cảm ơn vì đã giúp tôi."),
        w("どういたしまして", "dou itashimashite", "Không có gì", "A: ありがとう。 B: どういたしまして。 — A: Cảm ơn. B: Không có gì."),
        w("すみません", "sumimasen", "Xin lỗi / Xin phép / Cảm ơn", "すみません、駅はどこですか。 — Xin lỗi, nhà ga ở đâu ạ?"),
        w("ごめんなさい", "gomennasai", "Xin lỗi (thân mật hơn)", "遅れて、ごめんなさい。 — Xin lỗi vì đã đến muộn."),
        w("はじめまして", "hajimemashite", "Rất vui được gặp (lần đầu)", "はじめまして、ミンです。 — Rất vui được gặp, tôi là Minh."),
        w("よろしくお願いします", "yoroshiku onegaishimasu", "Mong được giúp đỡ", "どうぞよろしくお願いします。 — Rất mong được anh/chị giúp đỡ."),
        w("さようなら", "sayounara", "Tạm biệt", "先生、さようなら。 — Chào thầy, em về ạ."),
        w("また明日", "mata ashita", "Hẹn mai gặp lại", "じゃあ、また明日。 — Vậy hẹn mai gặp lại nhé."),
        w("いただきます", "itadakimasu", "Xin mời (nói trước khi ăn)", "手を合わせて「いただきます」と言います。 — Chắp tay nói \"itadakimasu\"."),
        w("ごちそうさまでした", "gochisousama deshita", "Cảm ơn bữa ăn (nói sau khi ăn)", "とてもおいしかったです。ごちそうさまでした。 — Rất ngon. Cảm ơn bữa ăn."),
        w("いってきます", "ittekimasu", "Tôi đi đây (khi rời nhà)", "いってきます！ — Con đi đây ạ!"),
        w("いってらっしゃい", "itterasshai", "Đi nhé (đáp lại)", "いってらっしゃい、気をつけて。 — Đi nhé, cẩn thận nha."),
        w("ただいま", "tadaima", "Tôi về rồi", "ただいま！ — Con về rồi!"),
        w("おかえりなさい", "okaerinasai", "Mừng bạn về", "おかえりなさい、お疲れさま。 — Mừng con về, vất vả rồi."),
        w("はい / いいえ", "hai / iie", "Vâng / Không", "はい、わかりました。 — Vâng, tôi hiểu rồi."),
        w("お願いします", "onegaishimasu", "Làm ơn / Xin hãy", "水をお願いします。 — Cho tôi xin nước."),
      ],
    },
    {
      title: "Tiếng Nhật N5: Số đếm và cách đếm",
      body: "Các số từ 1 đến 10, hàng chục, trăm, nghìn, vạn và một số từ đếm thường dùng (người, cái, tuổi).",
      words: [
        w("一", "ichi", "Một (1)", "一つください。 — Cho tôi một cái."),
        w("二", "ni", "Hai (2)", "二人で行きます。 — Hai người cùng đi."),
        w("三", "san", "Ba (3)", "三時に会いましょう。 — Hẹn gặp lúc ba giờ."),
        w("四", "shi / yon", "Bốn (4)", "四月に日本へ行きます。 — Tháng Tư tôi đi Nhật."),
        w("五", "go", "Năm (5)", "五分待ってください。 — Xin đợi năm phút."),
        w("六", "roku", "Sáu (6)", "六時に起きます。 — Tôi dậy lúc sáu giờ."),
        w("七", "shichi / nana", "Bảy (7)", "七月は暑いです。 — Tháng Bảy nóng."),
        w("八", "hachi", "Tám (8)", "八百円です。 — Tám trăm yên."),
        w("九", "kyuu / ku", "Chín (9)", "九時に寝ます。 — Tôi ngủ lúc chín giờ."),
        w("十", "juu", "Mười (10)", "十分かかります。 — Mất mười phút."),
        w("百", "hyaku", "Trăm (100)", "百円のパンです。 — Bánh mì giá một trăm yên."),
        w("千", "sen", "Nghìn (1.000)", "千円で足ります。 — Một nghìn yên là đủ."),
        w("万", "man", "Vạn (10.000)", "一万円をください。 — Cho tôi tờ một vạn yên."),
        w("零", "rei / zero", "Số không (0)", "電話番号は〇九〇です。 — Số điện thoại bắt đầu bằng 090."),
        w("ひとつ", "hitotsu", "Một cái", "りんごをひとつください。 — Cho tôi một quả táo."),
        w("ふたつ", "futatsu", "Hai cái", "コーヒーをふたつお願いします。 — Cho tôi hai cà phê."),
        w("〜人", "~nin", "Đếm người", "家族は四人です。 — Gia đình tôi có bốn người."),
        w("〜歳", "~sai", "Đếm tuổi", "私は二十歳です。 — Tôi hai mươi tuổi."),
        w("〜円", "~en", "Yên (tiền Nhật)", "これは三百円です。 — Cái này ba trăm yên."),
        w("いくつ", "ikutsu", "Bao nhiêu cái?", "みかんはいくつありますか。 — Có bao nhiêu quả quýt?"),
      ],
    },
    {
      title: "Tiếng Nhật N5: Gia đình và con người",
      body: "Từ vựng chỉ thành viên gia đình (nói về gia đình mình và gia đình người khác) và các từ chỉ người.",
      words: [
        w("家族", "kazoku", "Gia đình", "私の家族は五人です。 — Gia đình tôi có năm người."),
        w("父", "chichi", "Bố (của mình)", "父は会社員です。 — Bố tôi là nhân viên công ty."),
        w("母", "haha", "Mẹ (của mình)", "母は料理が上手です。 — Mẹ tôi nấu ăn giỏi."),
        w("お父さん", "otousan", "Bố (của người khác / gọi trực tiếp)", "お父さんはお元気ですか。 — Bố bạn có khỏe không?"),
        w("お母さん", "okaasan", "Mẹ (của người khác / gọi trực tiếp)", "お母さん、ただいま。 — Mẹ ơi, con về rồi."),
        w("兄", "ani", "Anh trai (của mình)", "兄は大学生です。 — Anh trai tôi là sinh viên."),
        w("姉", "ane", "Chị gái (của mình)", "姉は東京に住んでいます。 — Chị tôi sống ở Tokyo."),
        w("弟", "otouto", "Em trai", "弟は十歳です。 — Em trai tôi mười tuổi."),
        w("妹", "imouto", "Em gái", "妹はピアノを習っています。 — Em gái tôi đang học piano."),
        w("祖父", "sofu", "Ông (của mình)", "祖父は庭で花を育てています。 — Ông tôi trồng hoa trong vườn."),
        w("祖母", "sobo", "Bà (của mình)", "祖母は八十歳です。 — Bà tôi tám mươi tuổi."),
        w("友達", "tomodachi", "Bạn bè", "友達と映画を見ます。 — Tôi xem phim với bạn."),
        w("先生", "sensei", "Giáo viên", "田中先生は優しいです。 — Thầy Tanaka rất hiền."),
        w("学生", "gakusei", "Học sinh, sinh viên", "私は大学の学生です。 — Tôi là sinh viên đại học."),
        w("会社員", "kaishain", "Nhân viên công ty", "彼は会社員です。 — Anh ấy là nhân viên công ty."),
        w("医者", "isha", "Bác sĩ", "姉は医者です。 — Chị tôi là bác sĩ."),
        w("男の人", "otoko no hito", "Người đàn ông", "あの男の人はだれですか。 — Người đàn ông kia là ai?"),
        w("女の人", "onna no hito", "Người phụ nữ", "女の人が歩いています。 — Có một người phụ nữ đang đi bộ."),
        w("子ども", "kodomo", "Trẻ em", "子どもたちが公園で遊んでいます。 — Bọn trẻ đang chơi ở công viên."),
        w("赤ちゃん", "akachan", "Em bé", "赤ちゃんが笑っています。 — Em bé đang cười."),
      ],
    },
    {
      title: "Tiếng Nhật N5: Đồ ăn, thức uống",
      body: "Các món ăn, đồ uống và từ thường gặp khi đi nhà hàng ở Nhật.",
      words: [
        w("ご飯", "gohan", "Cơm / Bữa ăn", "ご飯を食べましょう。 — Ăn cơm thôi nào."),
        w("パン", "pan", "Bánh mì", "朝はパンを食べます。 — Buổi sáng tôi ăn bánh mì."),
        w("卵", "tamago", "Trứng", "卵を二つ使います。 — Dùng hai quả trứng."),
        w("肉", "niku", "Thịt", "肉より魚が好きです。 — Tôi thích cá hơn thịt."),
        w("魚", "sakana", "Cá", "魚を焼きます。 — Tôi nướng cá."),
        w("野菜", "yasai", "Rau", "野菜をたくさん食べてください。 — Hãy ăn nhiều rau."),
        w("果物", "kudamono", "Trái cây", "果物は体にいいです。 — Trái cây tốt cho cơ thể."),
        w("りんご", "ringo", "Táo", "りんごを一つ買いました。 — Tôi đã mua một quả táo."),
        w("みかん", "mikan", "Quýt", "冬はみかんがおいしいです。 — Mùa đông quýt rất ngon."),
        w("水", "mizu", "Nước", "水を一杯ください。 — Cho tôi một ly nước."),
        w("お茶", "ocha", "Trà", "お茶を飲みませんか。 — Bạn uống trà không?"),
        w("コーヒー", "koohii", "Cà phê", "コーヒーに砂糖を入れません。 — Tôi không cho đường vào cà phê."),
        w("牛乳", "gyuunyuu", "Sữa bò", "毎朝牛乳を飲みます。 — Mỗi sáng tôi uống sữa."),
        w("寿司", "sushi", "Sushi", "寿司が大好きです。 — Tôi rất thích sushi."),
        w("ラーメン", "raamen", "Mì ramen", "昼ご飯はラーメンです。 — Bữa trưa là ramen."),
        w("おいしい", "oishii", "Ngon", "このケーキはおいしいです。 — Bánh này ngon."),
        w("まずい", "mazui", "Dở", "このスープはまずいです。 — Món súp này dở."),
        w("甘い", "amai", "Ngọt", "チョコレートは甘いです。 — Sô-cô-la ngọt."),
        w("辛い", "karai", "Cay", "このカレーは辛いです。 — Món cà ri này cay."),
        w("メニュー", "menyuu", "Thực đơn", "メニューをください。 — Cho tôi xin thực đơn."),
      ],
    },
    {
      title: "Tiếng Nhật N5: Động từ thường dùng",
      body: "25 động từ N5 thiết yếu, ghi dạng ます (lịch sự) kèm ví dụ. Học thuộc để ghép câu đơn giản.",
      words: [
        w("食べます", "tabemasu", "Ăn", "朝ご飯を食べます。 — Tôi ăn sáng."),
        w("飲みます", "nomimasu", "Uống", "お茶を飲みます。 — Tôi uống trà."),
        w("見ます", "mimasu", "Xem, nhìn", "テレビを見ます。 — Tôi xem tivi."),
        w("聞きます", "kikimasu", "Nghe, hỏi", "音楽を聞きます。 — Tôi nghe nhạc."),
        w("読みます", "yomimasu", "Đọc", "本を読みます。 — Tôi đọc sách."),
        w("書きます", "kakimasu", "Viết", "手紙を書きます。 — Tôi viết thư."),
        w("話します", "hanashimasu", "Nói chuyện", "友達と話します。 — Tôi nói chuyện với bạn."),
        w("行きます", "ikimasu", "Đi", "学校へ行きます。 — Tôi đến trường."),
        w("来ます", "kimasu", "Đến", "友達が来ます。 — Bạn tôi sẽ đến."),
        w("帰ります", "kaerimasu", "Về", "六時に家へ帰ります。 — Tôi về nhà lúc sáu giờ."),
        w("起きます", "okimasu", "Thức dậy", "七時に起きます。 — Tôi dậy lúc bảy giờ."),
        w("寝ます", "nemasu", "Ngủ", "十一時に寝ます。 — Tôi đi ngủ lúc mười một giờ."),
        w("働きます", "hatarakimasu", "Làm việc", "銀行で働きます。 — Tôi làm việc ở ngân hàng."),
        w("勉強します", "benkyou shimasu", "Học", "毎日日本語を勉強します。 — Mỗi ngày tôi học tiếng Nhật."),
        w("買います", "kaimasu", "Mua", "くつを買います。 — Tôi mua giày."),
        w("会います", "aimasu", "Gặp", "友達に会います。 — Tôi gặp bạn."),
        w("待ちます", "machimasu", "Đợi", "ここで待ってください。 — Xin hãy đợi ở đây."),
        w("使います", "tsukaimasu", "Dùng", "はしを使います。 — Tôi dùng đũa."),
        w("作ります", "tsukurimasu", "Làm, chế tạo", "晩ご飯を作ります。 — Tôi nấu bữa tối."),
        w("入ります", "hairimasu", "Vào", "部屋に入ります。 — Tôi vào phòng."),
        w("出ます", "demasu", "Ra, rời đi", "八時に家を出ます。 — Tôi ra khỏi nhà lúc tám giờ."),
        w("開けます", "akemasu", "Mở (cái gì)", "窓を開けます。 — Tôi mở cửa sổ."),
        w("閉めます", "shimemasu", "Đóng (cái gì)", "ドアを閉めます。 — Tôi đóng cửa."),
        w("あります", "arimasu", "Có (đồ vật)", "机の上に本があります。 — Trên bàn có quyển sách."),
        w("います", "imasu", "Có (người, động vật)", "公園に犬がいます。 — Trong công viên có con chó."),
      ],
    },
    {
      title: "Tiếng Nhật N5: Địa điểm, phương tiện và thời gian",
      body: "Các từ chỉ nơi chốn, phương tiện đi lại và thời gian cần thiết để hỏi đường, nói giờ và ngày tháng.",
      words: [
        w("駅", "eki", "Nhà ga", "駅は近いです。 — Nhà ga gần."),
        w("学校", "gakkou", "Trường học", "学校は九時に始まります。 — Trường bắt đầu lúc chín giờ."),
        w("会社", "kaisha", "Công ty", "会社まで電車で行きます。 — Tôi đến công ty bằng tàu điện."),
        w("病院", "byouin", "Bệnh viện", "病院はどこですか。 — Bệnh viện ở đâu?"),
        w("銀行", "ginkou", "Ngân hàng", "銀行は三時までです。 — Ngân hàng mở đến ba giờ."),
        w("図書館", "toshokan", "Thư viện", "図書館で本を借ります。 — Tôi mượn sách ở thư viện."),
        w("店", "mise", "Cửa hàng", "あの店は安いです。 — Cửa hàng kia rẻ."),
        w("電車", "densha", "Tàu điện", "電車で通勤します。 — Tôi đi làm bằng tàu điện."),
        w("バス", "basu", "Xe buýt", "バスは十分ごとに来ます。 — Cứ mười phút có một chuyến xe buýt."),
        w("自転車", "jitensha", "Xe đạp", "自転車で学校へ行きます。 — Tôi đi xe đạp đến trường."),
        w("飛行機", "hikouki", "Máy bay", "飛行機で大阪へ行きます。 — Tôi đi Osaka bằng máy bay."),
        w("今日", "kyou", "Hôm nay", "今日は月曜日です。 — Hôm nay là thứ Hai."),
        w("明日", "ashita", "Ngày mai", "明日は休みです。 — Ngày mai là ngày nghỉ."),
        w("昨日", "kinou", "Hôm qua", "昨日は雨でした。 — Hôm qua trời mưa."),
        w("毎日", "mainichi", "Mỗi ngày", "毎日走ります。 — Ngày nào tôi cũng chạy bộ."),
        w("今", "ima", "Bây giờ", "今、何時ですか。 — Bây giờ là mấy giờ?"),
        w("朝", "asa", "Buổi sáng", "朝は忙しいです。 — Buổi sáng tôi bận."),
        w("夜", "yoru", "Buổi tối, ban đêm", "夜は静かです。 — Ban đêm yên tĩnh."),
        w("来週", "raishuu", "Tuần sau", "来週、旅行に行きます。 — Tuần sau tôi đi du lịch."),
        w("誕生日", "tanjoubi", "Sinh nhật", "誕生日はいつですか。 — Sinh nhật bạn là khi nào?"),
      ],
    },
  ],
  lessons: [
    {
      title: "Hiragana: 46 chữ cái cơ bản và cách đọc",
      body: `Hiragana (ひらがな) là bảng chữ mềm, dùng cho từ gốc Nhật, trợ từ và đuôi động từ. Đây là bước đầu tiên khi học tiếng Nhật.

## Nguyên âm (あ hàng)

- あ **a**, い **i**, う **u**, え **e**, お **o**

## Các hàng phụ âm

- か hàng K: か **ka**, き **ki**, く **ku**, け **ke**, こ **ko**
- さ hàng S: さ **sa**, し **shi**, す **su**, せ **se**, そ **so**
- た hàng T: た **ta**, ち **chi**, つ **tsu**, て **te**, と **to**
- な hàng N: な **na**, に **ni**, ぬ **nu**, ね **ne**, の **no**
- は hàng H: は **ha**, ひ **hi**, ふ **fu**, へ **he**, ほ **ho**
- ま hàng M: ま **ma**, み **mi**, む **mu**, め **me**, も **mo**
- や hàng Y: や **ya**, ゆ **yu**, よ **yo**
- ら hàng R: ら **ra**, り **ri**, る **ru**, れ **re**, ろ **ro**
- わ hàng W: わ **wa**, を **wo** (đọc là *o*, chỉ dùng làm trợ từ)
- ん **n**: âm mũi duy nhất, đứng một mình

## Quy tắc cần nhớ

1. **Dakuten (゛)** biến âm trong: か → が (**ga**), さ → ざ (**za**), た → だ (**da**), は → ば (**ba**).
2. **Handakuten (゜)** chỉ có ở hàng H: は → ぱ (**pa**).
3. **Âm ghép (youon)**: き + ゃ = きゃ (**kya**); chữ や/ゆ/よ viết nhỏ.
4. **Âm ngắt (sokuon)**: っ nhỏ nhân đôi phụ âm sau nó. Ví dụ: きって (**kitte**, con tem).
5. **Trường âm**: kéo dài nguyên âm. Ví dụ: おかあさん (**okaasan**, mẹ), せんせい (**sensei**, giáo viên).

## Mẹo học

Học mỗi ngày một hàng, viết tay mỗi chữ 10 lần, rồi tự kiểm tra bằng bộ đề *Hiragana: đọc và nhận diện* trên Lingua.`,
    },
    {
      title: "Katakana: chữ viết cho từ mượn",
      body: `Katakana (カタカナ) đọc giống hệt Hiragana nhưng nét thẳng, góc cạnh. Dùng để viết **từ mượn nước ngoài**, tên người nước ngoài, tên động vật, thực vật, âm thanh và nhấn mạnh.

## Ví dụ từ mượn

- コーヒー **koohii** — cà phê
- テレビ **terebi** — tivi
- パソコン **pasokon** — máy tính cá nhân
- アイスクリーム **aisukuriimu** — kem
- ホテル **hoteru** — khách sạn
- スマートフォン **sumaatofon** — điện thoại thông minh

## Cặp chữ dễ nhầm

- シ (**shi**) và ツ (**tsu**): nét của シ nằm ngang hơn, ツ dựng đứng hơn.
- ソ (**so**) và ン (**n**): ソ có nét ngắn bên trái, ン thì dài hơn.

## Quy tắc đặc biệt

1. Dấu kéo dài **ー** thay cho nguyên âm kéo dài: ケーキ (**keeki**, bánh ngọt).
2. Tên mình viết bằng Katakana: ミン (Minh), ハノイ (Hà Nội).
3. Âm không có trong Hiragana: ティ (**ti**), ファ (**fa**), ウィ (**wi**).

## Luyện tập

Thử viết tên của bạn, tên thành phố và món ăn yêu thích bằng Katakana.`,
    },
    {
      title: "Trợ từ は・が・を・に・で: cách dùng cơ bản",
      body: `Trợ từ (助詞) đứng sau danh từ và cho biết vai trò của từ đó trong câu. Với người mới, năm trợ từ dưới đây là quan trọng nhất.

## は (đọc là **wa**) — chủ đề

Đánh dấu cái mà ta đang nói đến.

- 私**は**学生です。 — Tôi là sinh viên.

## が — chủ ngữ, đối tượng của thích/giỏi

- 猫**が**います。 — Có con mèo.
- 寿司**が**好きです。 — Tôi thích sushi.

## を (đọc là **o**) — tân ngữ trực tiếp

- パン**を**食べます。 — Tôi ăn bánh mì.

## に — đích đến, thời điểm, người nhận

- 学校**に**行きます。 — Tôi đến trường.
- 七時**に**起きます。 — Tôi dậy lúc bảy giờ.
- 友達**に**会います。 — Tôi gặp bạn.

## で — nơi diễn ra hành động, phương tiện

- 図書館**で**勉強します。 — Tôi học ở thư viện.
- バス**で**行きます。 — Tôi đi bằng xe buýt.

## So sánh nhanh

- 学校**に**行きます (đi đến trường) và 学校**で**勉強します (học tại trường): *に* chỉ đích đến, *で* chỉ nơi hành động diễn ra.`,
    },
    {
      title: "Dạng lịch sự: です và ます",
      body: `Tiếng Nhật chia mức độ lịch sự. Với người mới, hãy dùng **dạng です/ます** — an toàn trong mọi tình huống.

## Câu danh từ với です

- 私は学生**です**。 — Tôi là sinh viên.
- 私は学生**ではありません**。 — Tôi không phải sinh viên.
- 昨日は雨**でした**。 — Hôm qua trời mưa.
- 昨日は雨**ではありませんでした**。 — Hôm qua trời không mưa.

## Động từ với ます

- Hiện tại / tương lai, khẳng định: 食べ**ます**
- Hiện tại / tương lai, phủ định: 食べ**ません**
- Quá khứ, khẳng định: 食べ**ました**
- Quá khứ, phủ định: 食べ**ませんでした**

## Ví dụ

- 毎朝コーヒーを飲み**ます**。 — Mỗi sáng tôi uống cà phê.
- 明日は学校へ行き**ません**。 — Ngày mai tôi không đến trường.
- 昨日映画を見**ました**。 — Hôm qua tôi đã xem phim.

## Mẹo

Chỉ cần thay đuôi **ます** là đổi được thì và khẳng định/phủ định, không cần thay đổi chủ ngữ.`,
    },
    {
      title: "Tự giới thiệu bản thân (自己紹介)",
      body: `Tự giới thiệu là tình huống đầu tiên bạn sẽ cần khi gặp người Nhật. Mẫu câu dưới đây dùng được ở lớp học, công ty và buổi làm quen.

## Mẫu hoàn chỉnh

> はじめまして。私は**ミン**です。ベトナムから来ました。大学生です。趣味は音楽です。どうぞよろしくお願いします。

Nghĩa: Rất vui được gặp. Tôi là Minh. Tôi đến từ Việt Nam. Tôi là sinh viên. Sở thích của tôi là âm nhạc. Mong được giúp đỡ.

## Từng thành phần

1. **Chào:** はじめまして。
2. **Tên:** 私は〇〇です。 / 〇〇と申します (rất lịch sự).
3. **Quê quán:** 〇〇から来ました。
4. **Nghề nghiệp:** 〇〇です。 (大学生 sinh viên, 会社員 nhân viên công ty)
5. **Sở thích:** 趣味は〇〇です。
6. **Kết:** どうぞよろしくお願いします。

## Hỏi lại người đối diện

- お名前は何ですか。 — Tên bạn là gì?
- どちらから来ましたか。 — Bạn đến từ đâu?
- お仕事は何ですか。 — Bạn làm nghề gì?

## Lưu ý văn hóa

Người Nhật thường cúi chào nhẹ khi giới thiệu. Không cần bắt tay trừ khi đối phương chủ động.`,
    },
    {
      title: "Dạng て (て形): cách chia và 3 cách dùng đầu tiên",
      body: `Dạng て là "chìa khóa" của rất nhiều mẫu câu N5. Bạn cần chia được dạng này trước khi học tiếp.

## Cách chia theo nhóm động từ

**Nhóm 1 (động từ gốc う):** đổi đuôi theo quy tắc.

- ～う・つ・る → **って**: 買う → 買**って**, 待つ → 待**って**, 帰る → 帰**って**
- ～む・ぶ・ぬ → **んで**: 飲む → 飲**んで**, 遊ぶ → 遊**んで**
- ～く → **いて**: 書く → 書**いて**
- ～ぐ → **いで**: 泳ぐ → 泳**いで**
- ～す → **して**: 話す → 話**して**
- Ngoại lệ: 行く → 行**って**

**Nhóm 2 (động từ ～る có nguyên âm i/e trước る):** bỏ る, thêm **て**: 食べる → 食べ**て**, 見る → 見**て**

**Nhóm 3 (bất quy tắc):** する → **して**, 来る → **きて**

## 3 cách dùng đầu tiên

1. **Yêu cầu:** V-て + ください — 待**って**ください。 (Xin hãy đợi.)
2. **Đang làm:** V-て + います — 勉強し**て**います。 (Tôi đang học.)
3. **Nối hành động:** V-て, V-て — 起き**て**、顔を洗っ**て**、朝ご飯を食べます。 (Dậy, rửa mặt, rồi ăn sáng.)

## Luyện tập

Chia dạng て cho: 書く, 飲む, 見る, 来る, 話す. Đáp án: 書いて, 飲んで, 見て, きて, 話して.`,
    },
  ],
  exams: [
    {
      title: "JLPT N5: Từ vựng cơ bản (Bộ 1)",
      body: "10 câu kiểm tra từ vựng N5: chào hỏi, số đếm, gia đình, đồ ăn và phương tiện.",
      timeLimitSeconds: 900,
      questions: [
        single("「ありがとうございます」 nghĩa là gì?", ["Cảm ơn", "Xin lỗi", "Chào buổi sáng", "Tạm biệt"], 0, "ありがとうございます nghĩa là \"cảm ơn\" (dạng lịch sự)."),
        single("「水」 đọc là gì?", ["みず", "ひ", "き", "かわ"], 0, "水 đọc là みず (nước). 火 là ひ (lửa), 木 là き (cây), 川 là かわ (sông)."),
        single("Cách đọc đúng của 「学校」 là?", ["がっこう", "がくこう", "がっこ", "がこう"], 0, "学校 đọc là がっこう, có âm ngắt っ."),
        single("「七」 là số mấy?", ["5", "6", "7", "8"], 2, "七 là số 7, đọc là しち hoặc なな."),
        single("「母」 nghĩa là gì (khi nói về mẹ của mình)?", ["Mẹ", "Bố", "Anh trai", "Chị gái"], 0, "母 (はは) là mẹ của chính mình. Mẹ của người khác là お母さん."),
        tf("「たべます」 nghĩa là \"uống\".", false, "たべます (食べます) nghĩa là ăn. Uống là のみます (飲みます)."),
        fill("Viết 「先生」 bằng hiragana.", ["せんせい"], "先生 đọc là せんせい (giáo viên)."),
        single("「電車」 nghĩa là gì?", ["Tàu điện", "Xe buýt", "Máy bay", "Xe đạp"], 0, "電車 (でんしゃ) là tàu điện. Xe buýt là バス."),
        multi("Chọn tất cả những từ chỉ đồ ăn hoặc thức uống.", ["ごはん", "くつ", "おちゃ", "かばん"], [0, 2], "ごはん là cơm, おちゃ là trà. くつ là giày, かばん là cặp."),
        single("「いくらですか」 dùng để hỏi điều gì?", ["Giá tiền", "Thời gian", "Địa điểm", "Tên người"], 0, "いくら dùng để hỏi giá. Hỏi giờ là なんじ, hỏi nơi là どこ, hỏi tên là なまえ."),
      ],
    },
    {
      title: "JLPT N5: Trợ từ cơ bản (は・が・を・に・で・と)",
      body: "10 câu điền trợ từ đúng vào chỗ trống. Phù hợp sau khi học bài Trợ từ.",
      timeLimitSeconds: 900,
      questions: [
        single("わたし＿＿がくせいです。", ["は", "を", "に", "で"], 0, "は đánh dấu chủ đề của câu: わたしは がくせいです。"),
        single("パン＿＿たべます。", ["を", "に", "で", "が"], 0, "を đánh dấu tân ngữ trực tiếp của động từ たべます。"),
        single("がっこう＿＿いきます。", ["に", "を", "が", "と"], 0, "に chỉ đích đến của động từ chuyển động: がっこうに いきます。"),
        single("バス＿＿がっこうへ いきます。", ["で", "に", "を", "が"], 0, "で chỉ phương tiện: バスで いきます。"),
        single("ともだち＿＿あいます。", ["に", "を", "で", "は"], 0, "あいます đi với に: ともだちに あいます。"),
        tf("「すしが すきです」 dùng が để đánh dấu đối tượng được thích.", true, "Với すき (thích) và じょうず (giỏi), đối tượng luôn đi với が."),
        fill("わたしは あした ともだち＿＿ えいがを みます。 (cùng với bạn)", ["と"], "と nghĩa là \"cùng với\": ともだちと えいがを みます。"),
        single("これ＿＿ ほんです。", ["は", "を", "に", "で"], 0, "これは ほんです。 là câu danh từ với は làm chủ đề."),
        single("としょかん＿＿ べんきょうします。", ["で", "に", "を", "が"], 0, "で đánh dấu nơi hành động diễn ra: としょかんで べんきょうします。"),
        multi("Chọn tất cả câu đúng ngữ pháp.", ["わたしは コーヒーを のみます。", "わたしは コーヒーに のみます。", "がっこうで にほんごを べんきょうします。", "がっこうを いきます。"], [0, 2], "Câu 2 sai vì tân ngữ đi với を. Câu 4 sai vì đích đến của いきます đi với に hoặc へ."),
      ],
    },
    {
      title: "Hiragana: đọc và nhận diện",
      body: "10 câu luyện đọc hiragana, âm ngắt và trường âm, phù hợp người mới bắt đầu.",
      timeLimitSeconds: 600,
      questions: [
        single("「さくら」 đọc bằng chữ La-tinh là?", ["sakura", "sukara", "sakora", "takura"], 0, "さ=sa, く=ku, ら=ra, ghép thành sakura (hoa anh đào)."),
        single("「ねこ」 là con vật nào?", ["Mèo", "Chó", "Cá", "Chim"], 0, "ねこ (猫) là con mèo. Chó là いぬ, cá là さかな, chim là とり."),
        tf("「ふじさん」 là tên một ngọn núi nổi tiếng ở Nhật.", true, "ふじさん (富士山) là núi Phú Sĩ."),
        single("Chữ nào đọc là \"ke\"?", ["け", "は", "ほ", "れ"], 0, "け = ke. は = ha, ほ = ho, れ = re."),
        single("Chữ nào đọc là \"n\"?", ["ん", "し", "そ", "ろ"], 0, "ん là âm mũi duy nhất, đọc là n."),
        fill("Viết 「ありがとう」 bằng chữ La-tinh (romaji).", ["arigatou", "arigato"], "あ=a, り=ri, が=ga, と=to, う=u (kéo dài) → arigatou."),
        multi("Chọn tất cả chữ là nguyên âm của tiếng Nhật.", ["あ", "か", "い", "さ", "う"], [0, 2, 4], "5 nguyên âm là あ い う え お. か và さ là phụ âm kết hợp với nguyên âm."),
        single("Chữ nào là âm ngắt (sokuon)?", ["っ", "つ", "う", "し"], 0, "っ (つ viết nhỏ) nhân đôi phụ âm tiếp theo, ví dụ きって."),
        single("「きょう」 đọc là?", ["kyou", "kiyo", "kyo", "kiou"], 0, "きょ là âm ghép kyo, thêm う kéo dài nên đọc là kyou (hôm nay)."),
        tf("Trợ từ 「を」 đọc là \"o\" và chỉ dùng làm trợ từ.", true, "を đọc như お và hầu như chỉ dùng làm trợ từ tân ngữ."),
      ],
    },
    {
      title: "JLPT N5: Luyện tập tổng hợp",
      body: "12 câu tổng hợp từ vựng, ngữ pháp và giao tiếp, giống một phần nhỏ của đề thi N5.",
      timeLimitSeconds: 1200,
      questions: [
        single("わたしは まいあさ ６じに ＿＿。", ["おきます", "おきません", "おきました", "おきて"], 0, "まいあさ (mỗi sáng) là thói quen hiện tại, dùng おきます."),
        single("きのう えいがを ＿＿。", ["みました", "みます", "みません", "みて"], 0, "きのう (hôm qua) cần thì quá khứ: みました."),
        single("あした がっこうへ ＿＿。 (phủ định)", ["いきません", "いきませんでした", "いきました", "いって"], 0, "あした là tương lai, phủ định lịch sự: いきません."),
        tf("「わたしは がくせいでした」 nghĩa là \"Tôi đã từng là sinh viên\".", true, "でした là quá khứ khẳng định của です."),
        fill("Viết 「にほん」 (Nhật Bản) bằng chữ Hán.", ["日本"], "日本 đọc là にほん (hoặc にっぽん), nghĩa là Nhật Bản."),
        single("Từ trái nghĩa của 「あつい」 (nóng, về thời tiết) là?", ["さむい", "あたらしい", "おおきい", "ひろい"], 0, "あつい (nóng) ↔ さむい (lạnh)."),
        single("「ひゃく」 là số mấy?", ["100", "10", "1000", "1"], 0, "ひゃく (百) là 100. じゅう là 10, せん là 1000."),
        multi("Chọn tất cả đuôi động từ dạng lịch sự.", ["ます", "ません", "だ", "ました"], [0, 1, 3], "ます, ません, ました đều là dạng lịch sự. だ là dạng thường."),
        single("「もういちど ゆっくり おねがいします」 nghĩa là gì?", ["Làm ơn nói lại chậm một lần nữa", "Cảm ơn rất nhiều", "Tôi không biết", "Chúc ngủ ngon"], 0, "もういちど = một lần nữa, ゆっくり = chậm rãi, おねがいします = làm ơn."),
        tf("「これ」 chỉ vật ở gần người nói.", true, "これ (cái này, gần người nói), それ (gần người nghe), あれ (xa cả hai)."),
        single("Khi nào nói 「いただきます」?", ["Trước khi ăn", "Sau khi ăn", "Khi đi ngủ", "Khi ra khỏi nhà"], 0, "いただきます nói trước bữa ăn; ごちそうさまでした nói sau bữa ăn."),
        single("「ここ」「そこ」「あそこ」: từ nào chỉ nơi xa cả người nói và người nghe?", ["あそこ", "ここ", "そこ", "どこ"], 0, "あそこ nghĩa là \"đằng kia\"."),
      ],
    },
  ],
};
