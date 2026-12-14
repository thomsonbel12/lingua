import { type LanguageSeed, single, multi, tf, fill, w } from "./types";

export const en: LanguageSeed = {
  code: "en",
  vocab: [
    {
      title: "English A2: Daily routine and everyday verbs",
      body: "20 words and phrases for talking about your day, from waking up to going to bed. Each entry has IPA pronunciation and an example sentence.",
      words: [
        w("wake up", "/weɪk ʌp/", "Thức dậy", "I wake up at six every morning."),
        w("get dressed", "/ɡet drest/", "Mặc quần áo", "She gets dressed before breakfast."),
        w("brush", "/brʌʃ/", "Đánh (răng), chải", "Brush your teeth twice a day."),
        w("commute", "/kəˈmjuːt/", "Đi làm, đi học hằng ngày", "My commute takes forty minutes."),
        w("breakfast", "/ˈbrekfəst/", "Bữa sáng", "I usually have toast for breakfast."),
        w("lunch", "/lʌntʃ/", "Bữa trưa", "We have lunch at noon."),
        w("dinner", "/ˈdɪnər/", "Bữa tối", "Dinner is at seven o'clock."),
        w("shower", "/ˈʃaʊər/", "Tắm vòi sen", "He takes a shower after running."),
        w("homework", "/ˈhoʊmwɜːrk/", "Bài tập về nhà", "I do my homework in the evening."),
        w("chore", "/tʃɔːr/", "Việc nhà", "Washing the dishes is my chore."),
        w("exercise", "/ˈeksərsaɪz/", "Tập thể dục", "I exercise three times a week."),
        w("relax", "/rɪˈlæks/", "Thư giãn", "On Sundays I relax at home."),
        w("alarm", "/əˈlɑːrm/", "Báo thức", "My alarm rings at 6:30."),
        w("schedule", "/ˈskedʒuːl/", "Lịch trình", "I have a busy schedule today."),
        w("routine", "/ruːˈtiːn/", "Thói quen hằng ngày", "A morning routine helps me stay calm."),
        w("late", "/leɪt/", "Muộn, trễ", "Sorry, I'm late for the meeting."),
        w("early", "/ˈɜːrli/", "Sớm", "She goes to bed early."),
        w("usually", "/ˈjuːʒuəli/", "Thường thường", "I usually walk to school."),
        w("sometimes", "/ˈsʌmtaɪmz/", "Thỉnh thoảng", "Sometimes we eat out on Fridays."),
        w("never", "/ˈnevər/", "Không bao giờ", "He never drinks coffee after 5 p.m."),
      ],
    },
    {
      title: "English A2-B1: Travel and airports",
      body: "20 useful words for planning a trip, checking in, and getting around. Ideal for IELTS speaking and real travel.",
      words: [
        w("passport", "/ˈpæspɔːrt/", "Hộ chiếu", "Don't forget your passport."),
        w("luggage", "/ˈlʌɡɪdʒ/", "Hành lý", "My luggage is too heavy."),
        w("boarding pass", "/ˈbɔːrdɪŋ pæs/", "Thẻ lên máy bay", "Please show your boarding pass."),
        w("departure", "/dɪˈpɑːrtʃər/", "Sự khởi hành", "The departure time is 9:15."),
        w("arrival", "/əˈraɪvl/", "Sự đến nơi", "Arrival is at noon."),
        w("delay", "/dɪˈleɪ/", "Sự chậm trễ", "The flight has a two-hour delay."),
        w("customs", "/ˈkʌstəmz/", "Hải quan", "We went through customs quickly."),
        w("reservation", "/ˌrezərˈveɪʃn/", "Việc đặt chỗ", "I have a reservation under Nguyen."),
        w("single room", "/ˈsɪŋɡl ruːm/", "Phòng đơn", "I'd like a single room for two nights."),
        w("check in", "/tʃek ɪn/", "Làm thủ tục nhận phòng/bay", "You can check in online."),
        w("check out", "/tʃek aʊt/", "Trả phòng", "We check out at eleven."),
        w("destination", "/ˌdestɪˈneɪʃn/", "Điểm đến", "Our final destination is Tokyo."),
        w("itinerary", "/aɪˈtɪnəreri/", "Lịch trình chuyến đi", "I sent you the itinerary by email."),
        w("sightseeing", "/ˈsaɪtsiːɪŋ/", "Tham quan", "We went sightseeing in the old town."),
        w("souvenir", "/ˌsuːvəˈnɪr/", "Quà lưu niệm", "I bought a souvenir for my mother."),
        w("currency", "/ˈkɜːrənsi/", "Tiền tệ", "What is the local currency?"),
        w("exchange rate", "/ɪksˈtʃeɪndʒ reɪt/", "Tỷ giá hối đoái", "The exchange rate is good today."),
        w("one-way", "/ˌwʌn ˈweɪ/", "Một chiều", "I need a one-way ticket."),
        w("round-trip", "/ˌraʊnd ˈtrɪp/", "Khứ hồi", "A round-trip ticket is cheaper."),
        w("platform", "/ˈplætfɔːrm/", "Sân ga", "The train leaves from platform 3."),
      ],
    },
    {
      title: "English B1: Work and the office (TOEIC essentials)",
      body: "20 workplace words that appear again and again in TOEIC and in real offices.",
      words: [
        w("colleague", "/ˈkɑːliːɡ/", "Đồng nghiệp", "My colleague will join the call."),
        w("manager", "/ˈmænɪdʒər/", "Quản lý", "Please ask your manager for approval."),
        w("deadline", "/ˈdedlaɪn/", "Hạn chót", "The deadline is next Friday."),
        w("meeting", "/ˈmiːtɪŋ/", "Cuộc họp", "The meeting starts at ten."),
        w("agenda", "/əˈdʒendə/", "Chương trình nghị sự", "Let's review the agenda first."),
        w("contract", "/ˈkɑːntrækt/", "Hợp đồng", "Both sides signed the contract."),
        w("invoice", "/ˈɪnvɔɪs/", "Hóa đơn", "I'll send you the invoice today."),
        w("budget", "/ˈbʌdʒɪt/", "Ngân sách", "We need to stay within the budget."),
        w("revenue", "/ˈrevənuː/", "Doanh thu", "Revenue grew by ten percent."),
        w("customer", "/ˈkʌstəmər/", "Khách hàng", "The customer is always right."),
        w("employee", "/ɪmˈplɔɪiː/", "Nhân viên", "All employees must wear ID badges."),
        w("employer", "/ɪmˈplɔɪər/", "Người sử dụng lao động", "My employer offers flexible hours."),
        w("resume", "/ˈrezəmeɪ/", "Sơ yếu lý lịch", "Please attach your resume."),
        w("interview", "/ˈɪntərvjuː/", "Buổi phỏng vấn", "I have a job interview tomorrow."),
        w("promotion", "/prəˈmoʊʃn/", "Sự thăng chức", "She got a promotion last month."),
        w("salary", "/ˈsæləri/", "Lương", "The salary is paid monthly."),
        w("attach", "/əˈtætʃ/", "Đính kèm", "I attached the report to this email."),
        w("postpone", "/poʊˈspoʊn/", "Hoãn lại", "We had to postpone the meeting."),
        w("approve", "/əˈpruːv/", "Phê duyệt", "The director approved the plan."),
        w("negotiate", "/nɪˈɡoʊʃieɪt/", "Đàm phán", "They negotiated a better price."),
      ],
    },
    {
      title: "English A2: Food, restaurants and cooking",
      body: "20 words for ordering food, describing taste, and talking about cooking.",
      words: [
        w("menu", "/ˈmenjuː/", "Thực đơn", "Can I see the menu, please?"),
        w("order", "/ˈɔːrdər/", "Gọi món", "Are you ready to order?"),
        w("starter", "/ˈstɑːrtər/", "Món khai vị", "I'll have soup as a starter."),
        w("main course", "/meɪn kɔːrs/", "Món chính", "The main course was delicious."),
        w("dessert", "/dɪˈzɜːrt/", "Món tráng miệng", "Would you like dessert?"),
        w("bill", "/bɪl/", "Hóa đơn (nhà hàng)", "Could we have the bill, please?"),
        w("tip", "/tɪp/", "Tiền boa", "We left a ten percent tip."),
        w("vegetarian", "/ˌvedʒəˈteriən/", "Người ăn chay", "I'm vegetarian, so no meat for me."),
        w("allergic", "/əˈlɜːrdʒɪk/", "Dị ứng", "He is allergic to peanuts."),
        w("spicy", "/ˈspaɪsi/", "Cay", "This curry is too spicy for me."),
        w("sweet", "/swiːt/", "Ngọt", "I don't like very sweet drinks."),
        w("sour", "/ˈsaʊər/", "Chua", "Lemons taste sour."),
        w("bitter", "/ˈbɪtər/", "Đắng", "Black coffee tastes bitter."),
        w("fresh", "/freʃ/", "Tươi", "The fish is fresh today."),
        w("recipe", "/ˈresəpi/", "Công thức nấu ăn", "Can you share the recipe?"),
        w("ingredient", "/ɪnˈɡriːdiənt/", "Nguyên liệu", "Flour is the main ingredient."),
        w("boil", "/bɔɪl/", "Luộc, đun sôi", "Boil the eggs for ten minutes."),
        w("fry", "/fraɪ/", "Chiên, rán", "Fry the onions until golden."),
        w("bake", "/beɪk/", "Nướng (bằng lò)", "I bake bread on weekends."),
        w("slice", "/slaɪs/", "Cắt lát", "Slice the tomatoes thinly."),
      ],
    },
    {
      title: "English B1: Essential phrasal verbs",
      body: "20 high-frequency phrasal verbs with clear meanings and natural example sentences.",
      words: [
        w("give up", "/ɡɪv ʌp/", "Từ bỏ", "Don't give up on your dreams."),
        w("look after", "/lʊk ˈæftər/", "Chăm sóc", "She looks after her grandmother."),
        w("look for", "/lʊk fɔːr/", "Tìm kiếm", "I'm looking for my keys."),
        w("turn on", "/tɜːrn ɑːn/", "Bật lên", "Please turn on the light."),
        w("turn off", "/tɜːrn ɔːf/", "Tắt đi", "Turn off your phone in class."),
        w("turn down", "/tɜːrn daʊn/", "Từ chối / vặn nhỏ", "He turned down the job offer."),
        w("put off", "/pʊt ɔːf/", "Hoãn lại", "Don't put off your homework."),
        w("carry on", "/ˈkæri ɑːn/", "Tiếp tục", "Carry on with your work."),
        w("find out", "/faɪnd aʊt/", "Tìm ra, phát hiện", "I found out the truth yesterday."),
        w("run into", "/rʌn ˈɪntuː/", "Tình cờ gặp", "I ran into an old friend."),
        w("get along with", "/ɡet əˈlɔːŋ wɪð/", "Hòa thuận với", "I get along with my coworkers."),
        w("take after", "/teɪk ˈæftər/", "Giống (người thân)", "She takes after her mother."),
        w("break down", "/breɪk daʊn/", "Hỏng, trục trặc", "My car broke down on the highway."),
        w("set up", "/set ʌp/", "Thành lập, thiết lập", "They set up a new company."),
        w("pick up", "/pɪk ʌp/", "Đón, nhặt lên", "I'll pick you up at eight."),
        w("drop off", "/drɑːp ɔːf/", "Thả xuống, đưa đến", "Can you drop me off at the station?"),
        w("work out", "/wɜːrk aʊt/", "Tập luyện / giải quyết", "I work out at the gym."),
        w("come up with", "/kʌm ʌp wɪð/", "Nghĩ ra", "She came up with a great idea."),
        w("fill in", "/fɪl ɪn/", "Điền vào", "Please fill in this form."),
        w("look forward to", "/lʊk ˈfɔːrwərd tuː/", "Mong đợi", "I look forward to meeting you."),
      ],
    },
  ],
  lessons: [
    {
      title: "Present Simple vs Present Continuous",
      body: `Two tenses, two different jobs. Mixing them up is one of the most common mistakes at A2.

## Present Simple

Use it for **habits, routines, facts and timetables**.

- I **wake up** at six every day. (habit)
- Water **boils** at 100 °C. (fact)
- The train **leaves** at 9:15. (timetable)

**Form:** subject + base verb (add **-s/-es** for he/she/it).
**Negative:** do not / does not + base verb. **Question:** Do/Does + subject + base verb?

Time words: *always, usually, often, sometimes, never, every day.*

## Present Continuous

Use it for **actions happening now** and **temporary situations**.

- I **am studying** right now.
- She **is staying** with her cousin this week.

**Form:** am/is/are + verb-**ing**.

Time words: *now, at the moment, today, this week.*

## State verbs

Verbs of state are normally *not* used in the continuous: *know, like, love, want, need, believe, understand.*

- Correct: I **know** the answer.
- Wrong: I am knowing the answer.

## Quick check

1. He ____ (work) in a bank. → works
2. They ____ (play) football now. → are playing
3. I ____ (not understand) this word. → don't understand`,
    },
    {
      title: "Past Simple: regular and irregular verbs",
      body: `Use the Past Simple for **finished actions at a definite time in the past**.

- I **visited** Da Nang last summer.
- She **bought** a new phone yesterday.

## Regular verbs

Add **-ed**: *work → worked, play → played.*
- Verbs ending in **-e** add **-d**: *like → liked.*
- Consonant + **y** → **-ied**: *study → studied.*
- Short verbs with one vowel + one consonant double the consonant: *stop → stopped.*

## Irregular verbs you must know

- be → **was/were**
- go → **went**
- have → **had**
- do → **did**
- see → **saw**
- eat → **ate**
- buy → **bought**
- take → **took**
- come → **came**
- make → **made**
- write → **wrote**
- know → **knew**

## Negatives and questions

Use **did** + base verb. Do not put the past form after *did*.

- Correct: I **didn't go** to school.
- Wrong: I didn't went to school.
- Correct: **Did** you **see** the film?

## Time expressions

*yesterday, last week, two days ago, in 2020, when I was a child.*`,
    },
    {
      title: "Articles: a, an, the, and no article",
      body: `Articles come before nouns. English learners often drop them or use the wrong one.

## a / an: one of many (first mention)

- Use **a** before a consonant *sound*: a book, a university (starts with /j/).
- Use **an** before a vowel *sound*: an apple, an hour (silent h).

*I saw **a** dog in the park.*

## the: specific or already known

- *The dog was very friendly.* (the dog we just mentioned)
- *The sun rises in the east.* (only one)
- *Please close the door.* (we both know which door)

## No article (zero article)

- Plural and uncountable nouns in general: *I like music. Dogs are loyal.*
- Meals, languages, most countries: *We have dinner at seven. She speaks Spanish. He lives in Vietnam.*

## Special cases

- Use **the** with rivers, oceans, mountain ranges and some countries: *the Mekong, the Pacific, the Alps, the United States.*
- Use **the** before superlatives: *the best, the most expensive.*

## Quick check

1. She is ___ engineer. → an
2. I love ___ coffee. → (no article)
3. ___ moon is bright tonight. → The`,
    },
    {
      title: "Prepositions of time and place: in, on, at",
      body: `*In, on, at* are tiny words that cause big mistakes. Learn the pattern from big to small.

## Time

- **in** months, years, seasons, parts of the day: *in May, in 2025, in summer, in the morning.*
- **on** days and dates: *on Monday, on 5 June, on my birthday.*
- **at** clock times and points in time: *at 7 o'clock, at noon, at night, at the weekend (UK).*

## Place

- **in** inside an area or enclosed space: *in Hanoi, in the room, in a box.*
- **on** a surface or line: *on the table, on the wall, on the second floor.*
- **at** a specific point: *at the bus stop, at school, at the door, at home.*

## Common fixed phrases

- *in the morning / afternoon / evening* but *at night*
- *on time* (punctual), *in time* (soon enough)
- *at home, at work, at school*, but *in hospital (UK)*, *in bed*

## Quick check

1. The meeting is ___ Tuesday. → on
2. I was born ___ 2002. → in
3. See you ___ 6:30. → at`,
    },
    {
      title: "Conditionals: zero, first and second",
      body: `Conditionals talk about results that depend on a condition (*if…*).

## Zero conditional: general truths

**if + present simple, present simple**

- If you heat ice, it **melts**.
- If I don't sleep well, I **feel** tired.

## First conditional: real or likely future

**if + present simple, will + base verb**

- If it rains tomorrow, we **will stay** at home.
- If you study hard, you **will pass** the exam.

Never use *will* in the *if* part: *If it **will** rain* is wrong.

## Second conditional: unreal or unlikely present/future

**if + past simple, would + base verb**

- If I **had** a million dollars, I **would travel** the world.
- If I **were** you, I **would take** the job.

With *be*, use **were** for all persons in formal English: *If I were rich…*

## Compare

- If I **win** the lottery, I **will buy** a house. (possible)
- If I **won** the lottery, I **would buy** a house. (unlikely)

## Quick check

1. If she ___ (call), I'll answer. → calls
2. If I ___ (be) taller, I would play basketball. → were`,
    },
    {
      title: "Present Perfect: have/has + past participle",
      body: `The Present Perfect connects the past with the present. It answers: *what is the result now?* or *how long until now?*

**Form:** have/has + past participle (*done, been, seen, written*).

## Three main uses

1. **Life experience (no time given):** I **have visited** Japan twice.
2. **Recent action with a result now:** I **have lost** my keys. (I can't open the door.)
3. **Unfinished state up to now:** I **have lived** here **for** five years.

## For vs since

- **for** + a length of time: *for two hours, for a year.*
- **since** + a starting point: *since 2019, since Monday.*

## Just, already, yet, ever, never

- *I have **just** finished.*
- *She has **already** left.*
- *Have you **ever** tried sushi?*
- *I haven't done it **yet**.*

## Present Perfect vs Past Simple

- **Past Simple:** finished time: *I saw that film **last year**.*
- **Present Perfect:** no finished time: *I **have seen** that film.*

Never use a finished time with the Present Perfect: *I have seen it yesterday* is wrong.`,
    },
  ],
  exams: [
    {
      title: "English A2: Grammar essentials (12 questions)",
      body: "Tenses, articles, quantifiers and comparatives for A2 level. Covers the first three lessons.",
      timeLimitSeconds: 900,
      questions: [
        single("She ___ to school every day.", ["go", "goes", "going", "gone"], 1, "With he/she/it in the Present Simple, add -s/-es: she goes."),
        single("Look! They ___ football now.", ["play", "plays", "are playing", "played"], 2, "\"Now\" signals an action happening at the moment: Present Continuous."),
        single("I ___ pizza yesterday.", ["eat", "ate", "eaten", "eating"], 1, "Yesterday needs the Past Simple. Irregular: eat → ate."),
        single("There isn't ___ milk in the fridge.", ["some", "any", "a", "many"], 1, "In negatives we use any with uncountable nouns: any milk."),
        single("He is ___ than his brother.", ["tall", "taller", "tallest", "more tall"], 1, "Short adjectives take -er for the comparative: taller."),
        tf("\"She don't like coffee.\" is a correct sentence.", false, "With she we use doesn't: \"She doesn't like coffee.\""),
        fill("I have lived here ___ 2015.", ["since"], "Since + a point in time (2015). For + a length of time."),
        single("___ I borrow your pen, please?", ["May", "Does", "Are", "Is"], 0, "May I...? is a polite way to ask permission."),
        multi("Choose all correct sentences.", ["I am studying English.", "She has two brothers.", "He go to work by bus.", "We were at home last night."], [0, 1, 3], "\"He go\" is wrong: it must be \"He goes\"."),
        single("There are two ___ in the room.", ["childs", "children", "childrens", "child"], 1, "The plural of child is irregular: children."),
        single("If it rains, we ___ at home.", ["will stay", "stayed", "would stay", "staying"], 0, "First conditional: if + present simple, will + base verb."),
        single("What time ___ the train leave?", ["do", "does", "is", "are"], 1, "Questions about timetables use the Present Simple: does the train leave."),
      ],
    },
    {
      title: "English B1: Grammar and structures (12 questions)",
      body: "Past perfect, conditionals, gerunds, passives, reported speech and linking words at B1 level.",
      timeLimitSeconds: 1200,
      questions: [
        single("By the time we arrived, the film ___.", ["already started", "had already started", "has already started", "was already starting"], 1, "An earlier past action before another past action uses the Past Perfect."),
        single("If I ___ you, I would take the job.", ["am", "was", "were", "be"], 2, "Second conditional with I/he/she often uses were: If I were you..."),
        single("She suggested ___ a taxi.", ["take", "to take", "taking", "took"], 2, "Suggest is followed by the -ing form: suggested taking."),
        single("The report ___ by Friday.", ["must finish", "must be finished", "must finishing", "must to finish"], 1, "Passive with a modal: modal + be + past participle."),
        tf("\"I look forward to see you.\" is correct.", false, "After look forward to we use the -ing form: \"look forward to seeing you.\""),
        fill("She has been working here ___ five years.", ["for"], "For + a length of time (five years)."),
        single("He said he ___ tired.", ["is", "was", "were", "be"], 1, "Reported speech shifts the tense back: is → was."),
        single("___ the rain, we went out.", ["Although", "Despite", "However", "Because"], 1, "Despite is followed by a noun phrase (the rain); although needs a clause."),
        multi("Choose all correct sentences.", ["I've never been to Japan.", "She's lived here since ten years.", "I used to play the piano.", "He is used to getting up early."], [0, 2, 3], "\"since ten years\" is wrong: it must be \"for ten years\"."),
        single("I wish I ___ more time.", ["have", "had", "will have", "would have"], 1, "Wishes about the present use the past simple: I wish I had."),
        single("This is the book ___ I told you about.", ["who", "which", "whose", "where"], 1, "Which refers to things. Who refers to people."),
        single("You ___ smoke here. It's forbidden.", ["mustn't", "don't have to", "needn't", "may"], 0, "Mustn't expresses prohibition. Don't have to means \"not necessary\"."),
      ],
    },
    {
      title: "English vocabulary: everyday and B1 words",
      body: "10 questions on meanings, synonyms, collocations and word forms.",
      timeLimitSeconds: 600,
      questions: [
        single("\"Reliable\" means ___.", ["dependable", "noisy", "expensive", "lazy"], 0, "A reliable person or thing can be trusted: dependable."),
        single("To \"postpone\" an event is to ___.", ["delay it to a later time", "cancel it forever", "start it early", "repeat it"], 0, "Postpone = put off until later."),
        single("\"Ancient\" means ___.", ["very old", "very new", "very big", "very fast"], 0, "Ancient describes something extremely old: ancient Rome."),
        single("Which word is closest in meaning to \"huge\"?", ["enormous", "tiny", "narrow", "quiet"], 0, "Huge and enormous both mean very big."),
        tf("\"Reluctant\" means very eager.", false, "Reluctant means unwilling or hesitant, the opposite of eager."),
        fill("The opposite of \"increase\" (starts with d): ___", ["decrease"], "Increase ↔ decrease."),
        single("I need to ___ a hotel room for the weekend.", ["book", "borrow", "lend", "steal"], 0, "Collocation: book a hotel room."),
        multi("Choose all fruits.", ["apple", "carrot", "banana", "potato"], [0, 2], "Apples and bananas are fruits. Carrots and potatoes are vegetables."),
        single("The sofa is very ___.", ["comfortable", "comfortably", "comfort", "comforts"], 0, "After \"is very\" we need an adjective: comfortable."),
        single("A person who speaks a language easily and smoothly is ___.", ["fluent", "silent", "rare", "absent"], 0, "Fluent describes smooth, easy speech."),
      ],
    },
    {
      title: "English phrasal verbs: practice test",
      body: "10 questions on common phrasal verbs with meaning, particles and usage.",
      timeLimitSeconds: 600,
      questions: [
        single("What does \"give up\" mean?", ["stop trying", "begin", "continue", "win"], 0, "Give up = stop trying or quit."),
        single("\"Look after\" means ___.", ["take care of", "search for", "look at", "wait for"], 0, "Look after = take care of: look after children."),
        single("He turned ___ the job offer.", ["down", "on", "up", "at"], 0, "Turn down = refuse."),
        single("I ran ___ an old friend yesterday.", ["into", "out", "off", "away"], 0, "Run into = meet by chance."),
        tf("\"Put off\" can mean \"postpone\".", true, "We put off the meeting = we postponed it."),
        fill("Please turn ___ the lights when you leave.", ["off"], "Turn off = switch off."),
        multi("Which phrasal verbs can mean \"continue\"?", ["carry on", "go on", "give in", "keep on"], [0, 1, 3], "Give in means surrender, not continue."),
        single("\"Get along with\" means ___.", ["have a good relationship with", "travel with", "depart from", "argue with"], 0, "We get along with people we like and understand."),
        single("She takes ___ her mother. They look the same.", ["after", "up", "off", "on"], 0, "Take after = resemble a family member."),
        single("\"Break down\" (about a car) means ___.", ["stop working", "increase", "begin", "grow"], 0, "A car that breaks down stops working."),
      ],
    },
    {
      title: "English for work: TOEIC-style questions",
      body: "10 workplace questions on emails, meetings and business vocabulary, in the style of TOEIC Part 5.",
      timeLimitSeconds: 600,
      questions: [
        single("Please ___ the attached file.", ["find", "finds", "founding", "found"], 0, "Fixed expression in emails: Please find the attached file."),
        single("The meeting has been ___ until next Monday.", ["postponed", "postpone", "postponing", "postpones"], 0, "Passive present perfect: has been + past participle."),
        single("We regret to ___ you that the position has been filled.", ["inform", "information", "informed", "informing"], 0, "After to + object we need a base verb: to inform you."),
        tf("\"Sincerely\" is an appropriate closing for a formal letter.", true, "Yours sincerely / Sincerely is standard for formal letters."),
        fill("I am writing to ___ about the job advertised on your website. (starts with i)", ["inquire", "enquire"], "Inquire/enquire = ask for information."),
        single("All employees must ___ with the safety rules.", ["comply", "complain", "compare", "compete"], 0, "Comply with = obey rules."),
        multi("Choose all appropriate formal openings.", ["Dear Mr. Smith,", "Hey dude,", "To whom it may concern,", "Yo team,"], [0, 2], "Hey dude and Yo team are informal."),
        single("Sales ___ by 12% last quarter.", ["rose", "raised", "rise", "arose"], 0, "Rose is the past tense of the intransitive verb rise."),
        single("A person who manages a company's accounts is an ___.", ["accountant", "receptionist", "janitor", "driver"], 0, "An accountant handles financial records."),
        single("Could you send me a ___ of the contract?", ["copy", "cope", "copied", "copying"], 0, "A copy of a document is the noun form."),
      ],
    },
  ],
};
