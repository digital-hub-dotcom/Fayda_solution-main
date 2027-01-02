/* ---------- Fayda Solution Full-System Multi-Language Engine (v452) ----------
 * Supports English + Ethiopia's federal & most widely spoken working languages:
 *   en (English), am (አማርኛ), om (Afaan Oromoo), ti (ትግርኛ), so (Soomaali), aa (Qafar Af)
 */
(function () {
  if (window.__faydaI18nReady) return;
  window.__faydaI18nReady = true;

  const SUPPORTED = ["en", "am", "om", "ti", "so", "aa"];

  // Exact-match UI phrase dictionary (canonical English -> { am, om, ti, so, aa })
  const DICT = {
    // Navigation & Sidebar
    "Home": { am: "መነሻ", om: "Fuula Duraa", ti: "መበገሲ", so: "Bogga Hore", aa: "Afa-guba" },
    "History": { am: "ታሪክ", om: "Seenaa", ti: "ታሪኽ", so: "Taariikh", aa: "Aydaadi" },
    "PDF Download": { am: "ፒዲኤፍ አውርድ", om: "PDF Buusi", ti: "ፒዲኤፍ ኣውርድ", so: "Soo Deji PDF", aa: "PDF Oobis" },
    "PDF": { am: "ፒዲኤፍ", om: "PDF", ti: "ፒዲኤፍ", so: "PDF", aa: "PDF" },
    "Deposit": { am: "ገንዘብ አስገባ", om: "Maallaqa Galchi", ti: "ገንዘብ ኣእቱ", so: "Lacag Dhig", aa: "Maalu Culus" },
    "Template": { am: "አብነት", om: "Unka", ti: "ቅጥዒ", so: "Qaabka", aa: "Qayna" },
    "Notifications": { am: "ማሳወቂያዎች", om: "Beeksisoota", ti: "መፍለጢታት", so: "Ogeysiisyo", aa: "Aysaxxaagitte" },
    "Menu & Theme": { am: "ምናሌ እና ገጽታ", om: "Baafata fi Bifa", ti: "ዝርዝርን ገጽታን", so: "Liiska & Muuqaalka", aa: "Mino kee Weelo" },
    "Account": { am: "መለያ", om: "Herrega", ti: "ኣካውንት", so: "Akoon", aa: "Akawunt" },
    "Processing…": { am: "በሂደት ላይ…", om: "Hojjechaa jira…", ti: "ኣብ መስርሕ…", so: "Waa la farsameynayaa…", aa: "Taamitaak yan…" },
    "Done": { am: "ተጠናቅቋል", om: "Xumurameera", ti: "ተዛዚሙ", so: "Waa la dhammeeyay", aa: "Gaba kale" },

    // Avatar Menu & Settings
    "📨 Support on Telegram (@digital2060)": {
      am: "📨 ቴሌግራም ድጋፍ (@digital2060)",
      om: "📨 Deeggarsa Telegram (@digital2060)",
      ti: "📨 ቴሌግራም ደገፍ (@digital2060)",
      so: "📨 Taageerada Telegram (@digital2060)",
      aa: "📨 Telegram Qokol (@digital2060)"
    },
    "☁ Telegram Backup": {
      am: "☁ ቴሌግራም ምትኬ",
      om: "☁ Kuusaa Telegram",
      ti: "☁ ቴሌግራም ምሕላው",
      so: "☁ Kaydka Telegram",
      aa: "☁ Telegram Daaqis"
    },
    "✈ Transfer to Telegram": {
      am: "✈ ወደ ቴሌግራም ላክ",
      om: "✈ Gara Telegram Ergi",
      ti: "✈ ናብ ቴሌግራም ስደድ",
      so: "✈ U Dir Telegram",
      aa: "✈ Telegramal Rub"
    },
    "Direct Message": {
      am: "ቀጥታ መልዕክት",
      om: "Ergaa Kallattii",
      ti: "ቀጥታ መልእኽቲ",
      so: "Farriin Toos ah",
      aa: "Sitta-li Farmo"
    },
    "Chat with Admin Support": {
      am: "ከአስተዳዳሪ ድጋፍ ጋር ይወያዩ",
      om: "Deeggarsa Bulchaa waliin haasa'i",
      ti: "ምስ ኣመሓዳሪ ደገፍ ተዛረብ",
      so: "La hadal Taageerada Maamulka",
      aa: "Xiinisso Qokol lih walal"
    },
    "⚙ Settings": { am: "⚙ ቅንብሮች", om: "⚙ Qindaa'ina", ti: "⚙ መዋቕር", so: "⚙ Dejinta", aa: "⚙ Daffeyna" },
    "Settings": { am: "ቅንብሮች", om: "Qindaa'ina", ti: "መዋቕር", so: "Dejinta", aa: "Daffeyna" },
    "🖥 Theme: Light": { am: "🖥 ገጽታ፡ ብሩህ", om: "🖥 Bifa: Ifaa", ti: "🖥 ገጽታ፡ ብሩህ", so: "🖥 Muuqaal: Iftiin", aa: "🖥 Weelo: Ifo" },
    "🌙 Theme: Dark": { am: "🌙 ገጽታ፡ ጨለማ", om: "🌙 Bifa: Dukkana", ti: "🌙 ገጽታ፡ ጸልማት", so: "🌙 Muuqaal: Madow", aa: "🌙 Weelo: Dite" },
    "↪ Logout": { am: "↪ ውጣ", om: "↪ Ba'i", ti: "↪ ውጻእ", so: "↪ Ka Bax", aa: "↪ Awq" },
    "No new notifications": { am: "አዲስ ማሳወቂያ የለም", om: "Beeksisa haaraan hin jiru", ti: "ሓድሽ መፍለጢ የለን", so: "Ogeysiis cusub ma jiro", aa: "Qusba aysaxxaag ma yan" },

    // Login / Sign Up / Forgot Password
    "National ID": { am: "ብሔራዊ መታወቂያ", om: "Waraqaa Eenyummaa Biyyaalessaa", ti: "ብሔራዊ መንነት", so: "Aqoonsiga Qaranka", aa: "Ayyuntiinoh Sumaaqita" },
    "Fayda": { am: "ፋይዳ", om: "Fayda", ti: "ፋይዳ", so: "Fayda", aa: "Fayda" },
    "National ID Converter Portal": {
      am: "የብሔራዊ መታወቂያ መለወጫ ፖርታል",
      om: "Poortaalii Jijjiirraa Waraqaa Eenyummaa",
      ti: "ፖርታል መቀየሪ ብሔራዊ መንነት",
      so: "Barta Beddelka Aqoonsiga Qaranka",
      aa: "Ayyuntiinoh Sumaaqitah Milaagih Booxa"
    },
    "National ID Converter": {
      am: "የብሔራዊ መታወቂያ መለወጫ",
      om: "Jijjiiraa Waraqaa Eenyummaa",
      ti: "መቀየሪ ብሔራዊ መንነት",
      so: "Beddelaha Aqoonsiga Qaranka",
      aa: "Ayyuntiinoh Sumaaqitah Milaag"
    },
    "Convert official Ethiopian Digital ID PDFs into print-ready PVC and A4 templates quickly and accurately.": {
      am: "የኢትዮጵያ ዲጂታል መታወቂያ ፒዲኤፎችን በፍጥነት እና በትክክል ለህትመት ዝግጁ ወደሆኑ PVC እና A4 ቅጾች ይለውጡ።",
      om: "PDF Waraqaa Eenyummaa Dijitaalaa Itoophiyaa saffisaa fi sirriitti gara unka maxxansa PVC fi A4 jijjiiri.",
      ti: "ወግዓዊ ፒዲኤፍ ዲጂታል መንነት ኢትዮጵያ ብፍጥነትን ብልክዕን ናብ ንሕትመት ድሉው PVC ከምኡ'ውን A4 ቀይር።",
      so: "Si dhakhso ah oo sax ah ugu beddel PDF-yada Aqoonsiga Dijitaalka Itoobiya qaababka PVC iyo A4 ee daabacaadda u diyaarsan.",
      aa: "Itiyoppiyak Dijital Sumaaqitah PDF-wa sissikuk PVC kee A4 qaynaatal milaag."
    },
    "Ethiopian Digital ID · Fast PDF & Card Studio": {
      am: "የኢትዮጵያ ዲጂታል መታወቂያ · ፈጣን ፒዲኤፍ እና ካርድ ስቱዲዮ",
      om: "Waraqaa Eenyummaa Dijitaalaa · Istudiyoo PDF fi Kaardii Saffisaa",
      ti: "ዲጂታል መንነት ኢትዮጵያ · ቅልጡፍ ፒዲኤፍን ካርድን",
      so: "Aqoonsiga Dijitaalka Itoobiya · Istuudiyaha PDF & Kaarka",
      aa: "Itiyoppiyak Dijital Sumaaqita · PDF kee Kaardi"
    },
    "Sign in to your account": { am: "ወደ መለያዎ ይግቡ", om: "Gara herrega keetii seeni", ti: "ናብ ኣካውንትኻ እቶ", so: "Gal akoonkaaga", aa: "Ku akawuntil culus" },
    "Create your account": { am: "አዲስ መለያ ይፍጠሩ", om: "Herrega haaraa uumi", ti: "ሓድሽ ኣካውንት ፍጠር", so: "Samee akoon cusub", aa: "Qusba akawunt hadlis" },
    "First Name": { am: "የመጀመሪያ ስም", om: "Maqaa Jalqabaa", ti: "ቀዳማይ ስም", so: "Magaca Koowaad", aa: "Naharsi Migaq" },
    "Last Name": { am: "የአባት ስም", om: "Maqaa Abbaa", ti: "ስም ኣቦ", so: "Magaca Aabbaha", aa: "Abbah Migaq" },
    "Email": { am: "ኢሜይል", om: "Imeelii", ti: "ኢመይል", so: "Iimayl", aa: "Imeel" },
    "Email Address": { am: "የኢሜይል አድራሻ", om: "Teessoo Imeelii", ti: "ኣድራሻ ኢመይል", so: "Cinwaanka Iimaylka", aa: "Imeel Guub" },
    "Password": { am: "የይለፍ ቃል", om: "Jecha Darbii", ti: "መሕለፊ ቃል", so: "Erayga Sirta", aa: "Sirri Qangara" },
    "Confirm Password": { am: "የይለፍ ቃል ያረጋግጡ", om: "Jecha Darbii Mirkaneessi", ti: "መሕለፊ ቃል ኣረጋግጽ", so: "Xaqiiji Erayga Sirta", aa: "Sirri Qangara Asmat" },
    "Sign In": { am: "ይግቡ", om: "Seeni", ti: "እቶ", so: "Soo Gal", aa: "Culus" },
    "Sign Up": { am: "ይመዝገቡ", om: "Galmaa'i", ti: "ተመዝገብ", so: "Isdiiwaangeli", aa: "Is-kuwris" },
    "Forgot password?": { am: "የይለፍ ቃል ረሱ?", om: "Jecha darbii dagattee?", ti: "መሕለፊ ቃል ረሲዕካ?", so: "Ma ilowday erayga sirta?", aa: "Sirri qangara habbaaltee?" },
    "Forgot Password": { am: "የይለፍ ቃል ዳግም አስጀምር", om: "Jecha Darbii Deebisi", ti: "መሕለፊ ቃል ዳግም ጀምር", so: "Dib u Deji Erayga Sirta", aa: "Sirri Qangara Qagis" },
    "Don't have an account?": { am: "መለያ የለዎትም?", om: "Herrega hin qabduu?", ti: "ኣካውንት የብልካን?", so: "Ma lihid akoon?", aa: "Akawunt ma litoo?" },
    "Already have an account?": { am: "አስቀድመው መለያ አለዎት?", om: "Duraan herrega qabdaa?", ti: "ቅድሚ ሕጂ ኣካውንት ኣለካ?", so: "Hore ma u lahayd akoon?", aa: "Naharak akawunt litoo?" },
    "Send OTP to Email": { am: "OTP ወደ ኢሜይል ላክ", om: "OTP gara Imeelii Ergi", ti: "OTP ናብ ኢመይል ስደድ", so: "U Dir OTP Iimaylka", aa: "OTP Imeelil Rub" },
    "6-Digit Verification Code": { am: "ባለ 6-አሃዝ ማረጋገጫ ኮድ", om: "Koodii Mirkaneessaa Dijitii-6", ti: "6-ኣሃዝ መረጋገጺ ኮድ", so: "Koodhka Xaqiijinta ee 6-lambar", aa: "6-Lakkoh Asmat Kood" },
    "New Password (min 6 characters)": { am: "አዲስ የይለፍ ቃል (ቢያንስ 6 ቁምፊ)", om: "Jecha Darbii Haaraa (yoo xiqqaate 6)", ti: "ሓድሽ መሕለፊ ቃል (ብውሑዱ 6)", so: "Eray Sir Cusub (ugu yaraan 6)", aa: "Qusba Sirri Qangara (6)" },
    "Confirm New Password": { am: "አዲስ የይለፍ ቃል ያረጋግጡ", om: "Jecha Darbii Haaraa Mirkaneessi", ti: "ሓድሽ መሕለፊ ቃል ኣረጋግጽ", so: "Xaqiiji Erayga Sirta Cusub", aa: "Qusba Sirri Qangara Asmat" },
    "Verify Code & Reset Password": { am: "ኮድ አረጋግጥ እና የይለፍ ቃል ቀይር", om: "Koodii Mirkaneessi fi Jecha Darbii Jijjiiri", ti: "ኮድ ኣረጋግጽን መሕለፊ ቃል ቀይርን", so: "Xaqiiji Koodhka & Beddel Sirta", aa: "Kood Asmat kee Sirri Milaag" },
    "Back to Sign In": { am: "ወደ መግቢያ ተመለስ", om: "Gara Seensaatti Deebi'i", ti: "ናብ መእተዊ ተመለስ", so: "Ku Noqo Soo Galitaanka", aa: "Culusul Gac" },
    "Enter your email address below. We will send a 6-digit verification code to your email so you can reset your password.": {
      am: "የኢሜይል አድራሻዎን ከታች ያስገቡ። የይለፍ ቃልዎን ለመቀየር ባለ 6-አሃዝ ማረጋገጫ ኮድ እንልክልዎታለን።",
      om: "Teessoo imeelii kee armaan gaditti galchi. Jecha darbii kee jijjiiruuf koodii mirkaneessaa dijitii 6 sitti ergina.",
      ti: "ኣድራሻ ኢመይልኻ ኣብ ታሕቲ ኣእቱ። መሕለፊ ቃልካ ንምቕያር 6-ኣሃዝ መረጋገጺ ኮድ ክንሰደልካ ኢና።",
      so: "Hoos geli cinwaanka iimaylkaaga. Waxaan kuu soo diri doonaa koodh 6-lambar ah si aad dib ugu dejiso eraygaaga sirta ah.",
      aa: "Ku imeel guub gubal culus. Ku sirri qangara milaagtuh 6-lakkoh asmat kood kol rubnenno."
    },

    // Main Tabs & Headings
    "# Convert using FAN": { am: "# በ FAN ቀይር", om: "# FAN tiin Jijjiiri", ti: "# ብ FAN ቀይር", so: "# Ku Beddel FAN", aa: "# FAN lih Milaag" },
    "FAN to ID Card": { am: "FAN ወደ መታወቂያ", om: "FAN gara Waraqaa Eenyummaa", ti: "FAN ናብ መታወቂያ", so: "FAN ilaa Kaarka Aqoonsiga", aa: "FAN ID Kaardih" },
    "PDF to ID Card": { am: "PDF ወደ መታወቂያ", om: "PDF gara Waraqaa Eenyummaa", ti: "PDF ናብ መታወቂያ", so: "PDF ilaa Kaarka Aqoonsiga", aa: "PDF ID Kaardih" },
    "Download All": { am: "ሁሉንም አውርድ", om: "Hunda Buusi", ti: "ኩሉ ኣውርድ", so: "Soo Deji Dhammaan", aa: "Inkih Oobis" },
    "⬇ Download All": { am: "⬇ ሁሉንም አውርድ", om: "⬇ Hunda Buusi", ti: "⬇ ኩሉ ኣውርድ", so: "⬇ Soo Deji Dhammaan", aa: "⬇ Inkih Oobis" },
    "3 Screenshot Basic ID": { am: "3 ስክሪንሾት መታወቂያ", om: "Suuraa Iskiriinii 3", ti: "3 ስክሪንሾት መንነት", so: "3 Sawirka Shaashadda", aa: "3 Iskiriin-shot ID" },
    "Upload PDF": { am: "ፒዲኤፍ ጫን", om: "PDF Olkaa'i", ti: "ፒዲኤፍ ጽዓን", so: "Soo Geli PDF", aa: "PDF Faylis" },
    "Upload Fayda PDF": { am: "የፋይዳ ፒዲኤፍ ጫን", om: "PDF Fayda Olkaa'i", ti: "ፒዲኤፍ ፋይዳ ጽዓን", so: "Soo Geli PDF-ka Fayda", aa: "Fayda PDF Faylis" },
    "Order in Mirrored A4": { am: "በተገለበጠ A4 አዘጋጅ", om: "A4 Garagaleen Qindeessi", ti: "ብዝተገልበጠ A4 ኣዳሉ", so: "Diyaari A4 Muraayad", aa: "A4 Mirrored Bicis" },
    "Convert using FAN": { am: "በ FAN ቁጥር ቀይር", om: "Lakkoofsa FAN tiin Jijjiiri", ti: "ብቁጽሪ FAN ቀይር", so: "Ku Beddel Lambarka FAN", aa: "FAN Lakkoh Milaag" },
    "3 Screenshots": { am: "3 ስክሪንሾቶች", om: "Suuraa Iskiriinii 3", ti: "3 ስክሪንሾታት", so: "3 Sawirro", aa: "3 Iskiriin-shotta" },

    // Tab Descriptions
    "Enter your 16-digit FAN number to receive an OTP and get your Fayda PDF / ID card.": {
      am: "OTP ለመቀበል እና የፋይዳ ፒዲኤፍ / መታወቂያ ካርድዎን ለማግኘት ባለ 16-አሃዝ የFAN ቁጥርዎን ያስገቡ።",
      om: "OTP argachuu fi PDF / kaardii eenyummaa Fayda argachuuf lakkoofsa FAN dijitii 16 galchi.",
      ti: "OTP ንምቕባልን ፒዲኤፍ / መንነት ካርድ ፋይዳ ንምርካብን 16-ኣሃዝ ቁጽሪ FAN ኣእቱ።",
      so: "Geli lambarkaaga FAN ee 16-lambar ah si aad u hesho OTP iyo PDF / kaarkaaga Fayda.",
      aa: "OTP kee Fayda PDF / ID kaardi geytuh ku 16-lakkoh FAN culus."
    },
    "16-digit FAN → OTP → PDF / ID Card.": {
      am: "16-አሃዝ FAN → OTP → ፒዲኤፍ / መታወቂያ ካርድ።",
      om: "FAN dijitii-16 → OTP → PDF / Kaardii ID.",
      ti: "16-ኣሃዝ FAN → OTP → ፒዲኤፍ / መንነት ካርድ።",
      so: "FAN 16-lambar → OTP → PDF / Kaarka ID.",
      aa: "16-lakkoh FAN → OTP → PDF / ID Kaardi."
    },
    "16-digit FAN → OTP → PDF (10 ETB) / ID Card (15 ETB).": {
      am: "16-አሃዝ FAN → OTP → ፒዲኤፍ (10 ብር) / መታወቂያ ካርድ (15 ብር)።",
      om: "FAN dijitii-16 → OTP → PDF (10 ETB) / Kaardii ID (15 ETB).",
      ti: "16-ኣሃዝ FAN → OTP → ፒዲኤፍ (10 ብር) / መንነት ካርድ (15 ብር)።",
      so: "FAN 16-lambar → OTP → PDF (10 ETB) / Kaarka ID (15 ETB).",
      aa: "16-lakkoh FAN → OTP → PDF (10 ETB) / ID Kaardi (15 ETB)."
    },
    "1 or multiple Fayda PDFs.": {
      am: "1 ወይም ብዙ የፋይዳ ፒዲኤፎችን ይምረጡ።",
      om: "PDF Fayda 1 ykn hedduu filadhu.",
      ti: "1 ወይ ብዙሕ ፒዲኤፍ ፋይዳ ምረጽ።",
      so: "Dooro 1 ama dhowr PDF oo Fayda ah.",
      aa: "1 hinnay maggo Fayda PDF doorit."
    },
    "Upload Profile, Front, and Back screenshots": {
      am: "የፎቶ (Profile)፣ የፊት እና የኋላ ስክሪንሾቶችን ይጫኑ",
      om: "Suuraa Piroofaayilii, Fuula Duraa fi Duubaa olkaa'i",
      ti: "ስእሊ ፕሮፋይል፣ ቅድሚትን ድሕሪትን ስክሪንሾት ጽዓን",
      so: "Soo geli sawirka Profile, Hore, iyo Dambe",
      aa: "Pirofayil, Afa kee Wadir iskiriin-shotta faylis"
    },
    "Profile, Front & Back.": {
      am: "ፎቶ፣ የፊት እና የኋላ።",
      om: "Piroofaayilii, Fuula Duraa fi Duubaa.",
      ti: "ፕሮፋይል፣ ቅድሚትን ድሕሪትን።",
      so: "Profile, Hore & Dambe.",
      aa: "Pirofayil, Afa kee Wadir."
    },
    "Free 5-slot Mirrored A4.": {
      am: "ነፃ ባለ 5-ካርድ የተገለበጠ A4።",
      om: "A4 garagalaa kaardii 5 tola.",
      ti: "ብነጻ 5-ካርድ ዝተገልበጠ A4።",
      so: "A4 Muraayad 5-kaarka oo bilaash ah.",
      aa: "Bilaash 5-kaardi Mirrored A4."
    },

    // Slots, Inputs, Placeholders, FAN OTP Flow
    "FAN Number (16 Digits)": { am: "የFAN ቁጥር (16 አሃዝ)", om: "Lakkoofsa FAN (Dijitii 16)", ti: "ቁጽሪ FAN (16 ኣሃዝ)", so: "Lambarka FAN (16 Lambar)", aa: "FAN Lakko (16 Lakkoh)" },
    "FAN Number (16 digits)": { am: "የFAN ቁጥር (16 አሃዝ)", om: "Lakkoofsa FAN (Dijitii 16)", ti: "ቁጽሪ FAN (16 ኣሃዝ)", so: "Lambarka FAN (16 Lambar)", aa: "FAN Lakko (16 Lakkoh)" },
    "Enter 16-digit FAN": { am: "16-አሃዝ FAN ያስገቡ", om: "FAN dijitii 16 galchi", ti: "16-ኣሃዝ FAN ኣእቱ", so: "Geli 16-lambar FAN", aa: "16-lakkoh FAN culus" },
    "Enter your 16-digit FAN number.": { am: "ባለ 16-አሃዝ የFAN ቁጥርዎን ያስገቡ።", om: "Lakkoofsa FAN dijitii 16 galchi.", ti: "16-ኣሃዝ ቁጽሪ FAN ኣእቱ።", so: "Geli lambarkaaga FAN ee 16-lambar ah.", aa: "Ku 16-lakkoh FAN culus." },
    "Enter your 16-digit FAN number to receive an OTP.": { am: "OTP ለመቀበል ባለ 16-አሃዝ የFAN ቁጥርዎን ያስገቡ።", om: "OTP argachuuf lakkoofsa FAN dijitii 16 galchi.", ti: "OTP ንምቕባል 16-ኣሃዝ ቁጽሪ FAN ኣእቱ።", so: "Geli 16-lambar FAN si aad u hesho OTP.", aa: "OTP geytuh 16-lakkoh FAN culus." },
    "✓ 16-digit FAN ready — tap Send OTP": { am: "✓ 16-አሃዝ FAN ዝግጁ ነው — OTP ላክ ይጫኑ", om: "✓ FAN dijitii 16 qophaa'eera — OTP Ergi tuqi", ti: "✓ 16-ኣሃዝ FAN ድሉው እዩ — OTP ስደድ ጠውቕ", so: "✓ 16-lambar FAN waa diyaar — taabo Dir OTP", aa: "✓ 16-lakkoh FAN bicise — OTP Rub xuk" },
    "Lost FAN or FIN?": { am: "FAN ወይም FIN ጠፋብዎ?", om: "FAN ykn FIN baddee?", ti: "FAN ወይ FIN ጠፊኡካ?", so: "Ma lumisay FAN ama FIN?", aa: "FAN hinnay FIN baytee?" },
    "Send OTP": { am: "OTP ላክ", om: "OTP Ergi", ti: "OTP ስደድ", so: "Dir OTP", aa: "OTP Rub" },
    "Sending OTP…": { am: "OTP በመላክ ላይ…", om: "OTP ergaa jira…", ti: "OTP ይስደድ ኣሎ…", so: "Diraya OTP…", aa: "OTP rubaak yan…" },
    "OTP Verification Code": { am: "የOTP ማረጋገጫ ኮድ", om: "Koodii Mirkaneessaa OTP", ti: "መረጋገጺ ኮድ OTP", so: "Koodhka Xaqiijinta OTP", aa: "OTP Asmat Kood" },
    "Enter 6-digit OTP": { am: "ባለ 6-አሃዝ OTP ያስገቡ", om: "OTP dijitii 6 galchi", ti: "6-ኣሃዝ OTP ኣእቱ", so: "Geli 6-lambar OTP", aa: "6-lakkoh OTP culus" },
    "Verify OTP": { am: "OTP አረጋግጥ", om: "OTP Mirkaneessi", ti: "OTP ኣረጋግጽ", so: "Xaqiiji OTP", aa: "OTP Asmat" },
    "Verifying…": { am: "በማረጋገጥ ላይ…", om: "Mirkaneessaa jira…", ti: "የረጋግጽ ኣሎ…", so: "Xaqiijinaya…", aa: "Asmataak yan…" },
    "OTP Active": { am: "OTP ንቁ ነው", om: "OTP Hojjechaa Jira", ti: "OTP ንጡፍ እዩ", so: "OTP Shaqaynaya", aa: "OTP Taamita" },
    "Change Number / Resend OTP": { am: "ቁጥር ቀይር / OTP እንደገና ላክ", om: "Lakkoofsa Jijjiiri / OTP Irra Deebi'i", ti: "ቁጽሪ ቀይር / OTP ዳግም ስደድ", so: "Beddel Lambarka / Dib u Dir OTP", aa: "Lakko Milaag / OTP Qagis" },
    "Start New Request": { am: "አዲስ ጥያቄ ጀምር", om: "Gaaffii Haaraa Jalqabi", ti: "ሓድሽ ሕቶ ጀምር", so: "Bilow Codsi Cusub", aa: "Qusba Essero Qimbis" },
    "✓ OTP Verified — PDF Ready": { am: "✓ OTP ተረጋግጧል — ፒዲኤፍ ዝግጁ ነው", om: "✓ OTP Mirkaneeffameera — PDF Qophaa'eera", ti: "✓ OTP ተረጋጊጹ — ፒዲኤፍ ድሉው እዩ", so: "✓ OTP Waa la Xaqiijiyay — PDF Diyaar", aa: "✓ OTP Asmate — PDF Bicise" },
    "✓ OTP Verified — Ready": { am: "✓ OTP ተረጋግጧል — ዝግጁ ነው", om: "✓ OTP Mirkaneeffameera — Qophaa'eera", ti: "✓ OTP ተረጋጊጹ — ድሉው እዩ", so: "✓ OTP Waa la Xaqiijiyay — Diyaar", aa: "✓ OTP Asmate — Bicise" },
    "Preparing PDF…": { am: "ፒዲኤፍ በማዘጋጀት ላይ…", om: "PDF qopheessaa jira…", ti: "ፒዲኤፍ ይዳሎ ኣሎ…", so: "Diyaarinaya PDF…", aa: "PDF bicisaak yan…" },
    "Generating ID Card…": { am: "መታወቂያ ካርድ በማዘጋጀት ላይ…", om: "Kaardii ID qopheessaa jira…", ti: "መንነት ካርድ ይዳሎ ኣሎ…", so: "Samaynaya Kaarka ID…", aa: "ID Kaardi bicisaak yan…" },
    "✦ ID Card (Paid)": { am: "✦ መታወቂያ ካርድ (ተከፍሏል)", om: "✦ Kaardii ID (Kaffalameera)", ti: "✦ መንነት ካርድ (ተኸፊሉ)", so: "✦ Kaarka ID (La Bixiyay)", aa: "✦ ID Kaardi (Mekelime)" },
    "⬇ Download PDF (Paid)": { am: "⬇ ፒዲኤፍ አውርድ (ተከፍሏል)", om: "⬇ PDF Buusi (Kaffalameera)", ti: "⬇ ፒዲኤፍ ኣውርድ (ተኸፊሉ)", so: "⬇ Soo Deji PDF (La Bixiyay)", aa: "⬇ PDF Oobis (Mekelime)" },
    "⬇ Download Fayda PDF (Paid)": { am: "⬇ ፋይዳ ፒዲኤፍ አውርድ (ተከፍሏል)", om: "⬇ PDF Fayda Buusi (Kaffalameera)", ti: "⬇ ፋይዳ ፒዲኤፍ ኣውርድ (ተኸፊሉ)", so: "⬇ Soo Deji Fayda PDF (La Bixiyay)", aa: "⬇ Fayda PDF Oobis (Mekelime)" },

    // Drop Zones & Slot Labels
    "Profile": { am: "ፎቶ (Profile)", om: "Piroofaayilii (Suuraa)", ti: "ፕሮፋይል (ስእሊ)", so: "Sawirka (Profile)", aa: "Pirofayil (Suura)" },
    "Front": { am: "የፊት ገጽ", om: "Fuula Duraa", ti: "ቅድሚት", so: "Hore", aa: "Afa" },
    "Back": { am: "የኋላ ገጽ", om: "Fuula Duubaa", ti: "ድሕሪት", so: "Dambe", aa: "Wadir" },
    "Fayda PDF(s)": { am: "የፋይዳ ፒዲኤፍ(ዎች)", om: "PDF Fayda", ti: "ፒዲኤፍ ፋይዳ", so: "Fayda PDF(yo)", aa: "Fayda PDF(wa)" },
    "ID Card Image(s)": { am: "የመታወቂያ ካርድ ምስል(ዎች)", om: "Suuraa Kaardii ID", ti: "ምስሊ መንነት ካርድ", so: "Sawirka Kaarka ID", aa: "ID Kaardih Suura" },
    "Select Multiple PDFs": { am: "ብዙ ፒዲኤፎችን ይምረጡ", om: "PDF Hedduu Filadhu", ti: "ብዙሕ ፒዲኤፍ ምረጽ", so: "Dooro Dhowr PDF", aa: "Maggo PDF Doorit" },
    "Select All at Once": { am: "ሁሉንም በአንድ ጊዜ ይምረጡ", om: "Hunda Al Tokkoon Filadhu", ti: "ኩሉ ብሓንሳብ ምረጽ", so: "Hal Mar Wada Dooro", aa: "Inkih Inki Addah Doorit" },
    "Click to select 1 or multiple PDFs": { am: "1 ወይም ብዙ ፒዲኤፎችን ለመምረጥ ይጫኑ", om: "PDF 1 ykn hedduu filachuuf cuqaasi", ti: "1 ወይ ብዙሕ ፒዲኤፍ ንምምራጽ ጠውቕ", so: "Guji si aad u doorato 1 ama dhowr PDF", aa: "1 hinnay maggo PDF doorittuh xuk" },
    "Click to select 1 or multiple (5+) ID card images": { am: "1 ወይም ብዙ (5+) የመታወቂያ ምስሎችን ለመምረጥ ይጫኑ", om: "Suuraa kaardii 1 ykn hedduu (5+) filachuuf cuqaasi", ti: "1 ወይ ብዙሕ (5+) ምስሊ ካርድ ንምምራጽ ጠውቕ", so: "Guji si aad u doorato 1 ama ka badan (5+) sawirro", aa: "1 hinnay maggo (5+) ID suura doorittuh xuk" },
    "Click to select Profile screenshot": { am: "የፎቶ ስክሪንሾት ለመምረጥ ይጫኑ", om: "Suuraa Piroofaayilii filachuuf cuqaasi", ti: "ስክሪንሾት ፕሮፋይል ንምምራጽ ጠውቕ", so: "Guji si aad u doorato sawirka Profile", aa: "Pirofayil iskiriin-shot doorittuh xuk" },
    "Click to select Front screenshot": { am: "የፊት ገጽ ስክሪንሾት ለመምረጥ ይጫኑ", om: "Suuraa Fuula Duraa filachuuf cuqaasi", ti: "ስክሪንሾት ቅድሚት ንምምራጽ ጠውቕ", so: "Guji si aad u doorato sawirka Hore", aa: "Afa iskiriin-shot doorittuh xuk" },
    "Click to select Back screenshot": { am: "የኋላ ገጽ ስክሪንሾት ለመምረጥ ይጫኑ", om: "Suuraa Fuula Duubaa filachuuf cuqaasi", ti: "ስክሪንሾት ድሕሪት ንምምራጽ ጠውቕ", so: "Guji si aad u doorato sawirka Dambe", aa: "Wadir iskiriin-shot doorittuh xuk" },

    // Color Mode, Templates & Actions
    "Field Label Color": { am: "የመስክ መለያ ቀለም", om: "Halluu Maqaa Dirree", ti: "ሕብሪ መለለዪ ዓውዲ", so: "Midabka Cinwaanka Xogta", aa: "Aydaadi Migaq Halluu" },
    "Terracotta": { am: "ቡናማ-ብርቱካናማ", om: "Burtukaana-Magaala", ti: "ቡናዊ-ኣራንሺ", so: "Buni-Oranji", aa: "Terracotta" },
    "Olive Green": { am: "ወይራ አረንጓዴ", om: "Magariisa Ejersaa", ti: "ቀጠልያ ኣውሊዕ", so: "Cagaar Saytuun", aa: "Olive Green" },
    "Photo Background": { am: "የፎቶ ዳራ", om: "Duuba Suuraa", ti: "ድሕረ ባይታ ስእሊ", so: "Gadaalka Sawirka", aa: "Sawir Wadir" },
    "Clean Cutout": { am: "ንፁህ ዳራ", om: "Qulqulluu", ti: "ጽሩይ ድሕረ ባይታ", so: "Gadaal Nadiif ah", aa: "Sayto Wadir" },
    "White Photo Halo": { am: "ነጭ የፎቶ ጠርዝ", om: "Naannoo Adii", ti: "ጻዕዳ ጠርዝ", so: "Wareeg Caddaan", aa: "Qado Halo" },
    "Choose your photo mode and card template color.": { am: "የፎቶ ሁነታ እና የካርድ አብነት ቀለም ይምረጡ።", om: "Haala suuraa fi halluu unka kaardii filadhu.", ti: "ሁነታ ስእሊን ሕብሪ ቅጥዒ ካርድን ምረጽ።", so: "Dooro habka sawirka iyo midabka qaabka kaarka.", aa: "Sawir halat kee kaardii qayna halluu doorit." },
    "Output Color Mode": { am: "የፎቶ ቀለም ምርጫ", om: "Haala Halluu Suuraa", ti: "ምርጫ ሕብሪ ስእሊ", so: "Habka Midabka Sawirka", aa: "Suurah Bisu Doorit" },
    "Color Photo": { am: "ባለ ቀለም ፎቶ", om: "Suuraa Halluu", ti: "ብሕብሪ ስእሊ", so: "Sawir Midab leh", aa: "Bisu le Suura" },
    "Black & White": { am: "ጥቁር እና ነጭ", om: "Gurraachaa fi Adii", ti: "ጸሊምን ጻዕዳን", so: "Madow & Caddaan", aa: "Data kee Qado" },
    "Selected Template": { am: "የተመረጠ አብነት", om: "Unka Filatame", ti: "ዝተመርጸ ቅጥዒ", so: "Qaabka La Doortay", aa: "Doorimte Qayna" },
    "Card Template Option": { am: "የካርድ አብነት አማራጭ", om: "Filannoo Unka Kaardii", ti: "ኣማራጺ ቅጥዒ ካርድ", so: "Doorashada Qaabka Kaarka", aa: "Kaardih Qaynah Doorit" },
    "Change ▾": { am: "ቀይር ▾", om: "Jijjiiri ▾", ti: "ቀይር ▾", so: "Beddel ▾", aa: "Milaag ▾" },
    "Select Card Template": { am: "የካርድ አብነት ይምረጡ", om: "Unka Kaardii Filadhu", ti: "ቅጥዒ ካርድ ምረጽ", so: "Dooro Qaabka Kaarka", aa: "Kaardih Qayna Doorit" },
    "Convert PDF": { am: "ፒዲኤፍ ቀይር", om: "PDF Jijjiiri", ti: "ፒዲኤፍ ቀይር", so: "Beddel PDF", aa: "PDF Milaag" },
    "Convert Images": { am: "ምስሎችን ቀይር", om: "Suuraawwan Jijjiiri", ti: "ምስልታት ቀይር", so: "Beddel Sawirrada", aa: "Suurwa Milaag" },
    "Low balance (10 ETB PDF · 15 ETB FAN Card).": {
      am: "በቂ ቀሪ ሂሳብ የለም (10 ብር ፒዲኤፍ · 15 ብር FAN ካርድ)።",
      om: "Herregni gahaan hin jiru (10 ETB PDF · 15 ETB Kaardii FAN).",
      ti: "እኹል ቀሪ ሂሳብ የለን (10 ብር ፒዲኤፍ · 15 ብር FAN ካርድ)።",
      so: "Hadhaagu ma filna (10 ETB PDF · 15 ETB Kaarka FAN).",
      aa: "Raqte maalu ma xiqa (10 ETB PDF · 15 ETB FAN Kaardi)."
    },
    "Deposit ETB to convert.": { am: "ለመቀየር ብር ያስገቡ።", om: "Jijjiiruuf ETB galchi.", ti: "ንምቕያር ብር ኣእቱ።", so: "Dhig ETB si aad u beddesho.", aa: "Milaagtuh ETB culus." },
    "Deposit Funds": { am: "ገንዘብ አስገባ", om: "Maallaqa Galchi", ti: "ገንዘብ ኣእቱ", so: "Lacag Dhig", aa: "Maalu Culus" },
    "Direct 5-slot Mirrored A4 (HD JPG or PDF).": {
      am: "ቀጥታ ባለ 5-ካርድ የተገለበጠ A4 (HD JPG ወይም PDF)።",
      om: "Kallattiin A4 garagalaa kaardii 5 (HD JPG ykn PDF).",
      ti: "ቀጥታ 5-ካርድ ዝተገልበጠ A4 (HD JPG ወይ PDF)።",
      so: "Toos 5-kaarka A4 Muraayad (HD JPG ama PDF).",
      aa: "Sitta-li 5-kaardi Mirrored A4 (HD JPG hinnay PDF)."
    },

    // Review & Result Screen
    "Review Extracted Data": { am: "የወጣውን መረጃ ይገምግሙ", om: "Odeeffannoo Bahe Sakatta'i", ti: "ዝወጸ ሓበሬታ ገምግም", so: "Hubi Xogta La Soo Saaray", aa: "Yawqe Oyti Cubbus" },
    "← Back": { am: "← ተመለስ", om: "← Duubatti", ti: "← ተመለስ", so: "← Dib u Noqo", aa: "← Wadir" },
    "Review & generate.": { am: "ይገምግሙ እና ያዘጋጁ።", om: "Sakatta'i fi qopheessi.", ti: "ገምግምን ኣዳሉን።", so: "Hubi oo samee.", aa: "Cubbus kee bicis." },
    "ID Card Ready": { am: "መታወቂያ ካርድ ዝግጁ ነው", om: "Kaardiin Eenyummaa Qophaa'eera", ti: "መንነት ካርድ ድሉው እዩ", so: "Kaarka Aqoonsigu Waa Diyaar", aa: "ID Kaardi Bicise" },
    "+ Convert Another": { am: "+ ሌላ ቀይር", om: "+ Kan Biraa Jijjiiri", ti: "+ ካልእ ቀይር", so: "+ Beddel Mid Kale", aa: "+ Akat Milaag" },
    "⬇ Download Merged A4 Mirrored (JPG)": { am: "⬇ የተገለበጠ A4 አውርድ (JPG)", om: "⬇ A4 Garagalaa Buusi (JPG)", ti: "⬇ ዝተገልበጠ A4 ኣውርድ (JPG)", so: "⬇ Soo Deji A4 Muraayad (JPG)", aa: "⬇ Mirrored A4 Oobis (JPG)" },
    "⬇ Download Merged A4 Mirrored (PDF)": { am: "⬇ የተገለበጠ A4 አውርድ (PDF)", om: "⬇ A4 Garagalaa Buusi (PDF)", ti: "⬇ ዝተገልበጠ A4 ኣውርድ (PDF)", so: "⬇ Soo Deji A4 Muraayad (PDF)", aa: "⬇ Mirrored A4 Oobis (PDF)" },
    "⬇ Download Normal Card JPG": { am: "⬇ መደበኛ ካርድ አውርድ (JPG)", om: "⬇ Kaardii Idilee Buusi (JPG)", ti: "⬇ ልሙድ ካርድ ኣውርድ (JPG)", so: "⬇ Soo Deji Kaarka Caadiga (JPG)", aa: "⬇ Kaardi Oobis (JPG)" },
    "⬇ Download Normal Card PDF": { am: "⬇ መደበኛ ካርድ አውርድ (PDF)", om: "⬇ Kaardii Idilee Buusi (PDF)", ti: "⬇ ልሙድ ካርድ ኣውርድ (PDF)", so: "⬇ Soo Deji Kaarka Caadiga (PDF)", aa: "⬇ Kaardi Oobis (PDF)" },
    "⬇ Download All Separate JPGs": { am: "⬇ ሁሉንም በተናጠል አውርድ (JPG)", om: "⬇ Hunda Kophaatti Buusi (JPG)", ti: "⬇ ኩሉ ብውልቂ ኣውርድ (JPG)", so: "⬇ Soo Deji Dhammaan (JPG)", aa: "⬇ Inkih Dibuk Oobis (JPG)" },
    "⬇ Download All Separate PDFs": { am: "⬇ ሁሉንም በተናጠል አውርድ (PDF)", om: "⬇ Hunda Kophaatti Buusi (PDF)", ti: "⬇ ኩሉ ብውልቂ ኣውርድ (PDF)", so: "⬇ Soo Deji Dhammaan (PDF)", aa: "⬇ Inkih Dibuk Oobis (PDF)" },
    "🖨 Print A4": { am: "🖨 A4 አትም", om: "🖨 A4 Maxxansi", ti: "🖨 A4 ሕተም", so: "🖨 Daabac A4", aa: "🖨 A4 Matbaq" },
    "◑ Profile: Color / B&W": { am: "◑ ፎቶ፡ ቀለም / ጥቁርና ነጭ", om: "◑ Suuraa: Halluu / Gurraacha", ti: "◑ ስእሊ፡ ሕብሪ / ጸሊምን ጻዕዳን", so: "◑ Sawir: Midab / Madow", aa: "◑ Suura: Bisu / Data" },
    "✦ Bg: Clean / White Halo": { am: "✦ ዳራ፡ ንፁህ / ነጭ ጠርዝ", om: "✦ Duuba: Qulqulluu / Adii", ti: "✦ ድሕረ ባይታ፡ ጽሩይ / ጻዕዳ", so: "✦ Gadaal: Nadiif / Caddaan", aa: "✦ Wadir: Sayto / Qado" },
    "✦ Bg: Clean Background": { am: "✦ ዳራ፡ ንፁህ ዳራ", om: "✦ Duuba: Qulqulluu", ti: "✦ ድሕረ ባይታ፡ ጽሩይ", so: "✦ Gadaal: Nadiif", aa: "✦ Wadir: Sayto" },
    "✦ Bg: White Photo Halo": { am: "✦ ዳራ፡ ነጭ የፎቶ ጠርዝ", om: "✦ Duuba: Naannoo Adii", ti: "✦ ድሕረ ባይታ፡ ጻዕዳ ጠርዝ", so: "✦ Gadaal: Wareeg Caddaan", aa: "✦ Wadir: Qado Halo" },

    // History Page
    "Conversion History": { am: "የለውጥ ታሪክ", om: "Seenaa Jijjiirraa", ti: "ታሪኽ ምቕያር", so: "Taariikhda Beddelka", aa: "Milaag Aydaadi" },
    "Total:": { am: "ጠቅላላ፡", om: "Waliigala:", ti: "ጠቕላላ፡", so: "Wadarta:", aa: "Inkih:" },
    "⬇ Download Merged 5-in-1 A4 (JPG)": { am: "⬇ 5-በ-1 የተገለበጠ A4 (JPG)", om: "⬇ A4 5-tokkotti Buusi (JPG)", ti: "⬇ 5-ብ-1 ዝተገልበጠ A4 (JPG)", so: "⬇ Soo Deji 5-in-1 A4 (JPG)", aa: "⬇ 5-in-1 A4 Oobis (JPG)" },
    "⬇ Download Merged A4 (PDF)": { am: "⬇ የተዋሃደ A4 አውርድ (PDF)", om: "⬇ A4 Walitti Makame (PDF)", ti: "⬇ ዝተዋሃደ A4 ኣውርድ (PDF)", so: "⬇ Soo Deji A4 Isku-dhafan (PDF)", aa: "⬇ A4 PDF Oobis" },
    "⬇ Download Separate JPGs": { am: "⬇ በተናጠል አውርድ (JPG)", om: "⬇ Kophaa Kophaatti Buusi (JPG)", ti: "⬇ ብውልቂ ኣውርድ (JPG)", so: "⬇ Soo Deji Goos-goos (JPG)", aa: "⬇ Dibuk JPG Oobis" },
    "Select 5 in Sequence (1–5)": { am: "5 በቅደም ተከተል ምረጥ (1–5)", om: "5 Tartiibaan Filadhu (1–5)", ti: "5 ብተርታ ምረጽ (1–5)", so: "Dooro 5 Isku-xiga (1–5)", aa: "5 Tartiibih Doorit (1–5)" },
    "Clear Selection": { am: "ምርጫ አጽዳ", om: "Filannoo Haqi", ti: "ምርጫ ኣጽሪ", so: "Nadiifi Doorashada", aa: "Doorit Dug" },
    "5-Row Mirrored A4 Sheet Preview (Rows 1 → 5 in Sequence)": {
      am: "ባለ 5-ረድፍ የተገለበጠ A4 ቅድመ እይታ (ረድፍ 1 → 5)",
      om: "Mul'ata A4 Garagalaa Tarree 5 (Tarree 1 → 5)",
      ti: "5-መስርዕ ዝተገልበጠ A4 ቅድመ ትርኢት (1 → 5)",
      so: "Muuqaalka Xaashida A4 5-Saf (Safafka 1 → 5)",
      aa: "5-Saf Mirrored A4 Mabla (1 → 5)"
    },
    "# / Select": { am: "# / ምረጥ", om: "# / Filadhu", ti: "# / ምረጽ", so: "# / Dooro", aa: "# / Doorit" },
    "FCN / File Name": { am: "FCN / የፋይል ስም", om: "FCN / Maqaa Faayilii", ti: "FCN / ስም ፋይል", so: "FCN / Magaca Faylka", aa: "FCN / Fayli Migaq" },
    "Date": { am: "ቀን", om: "Guyyaa", ti: "ዕለት", so: "Taariikh", aa: "Ayro" },
    "Status": { am: "ሁኔታ", om: "Haala", ti: "ኩነታት", so: "Xaalad", aa: "Caalat" },
    "Download": { am: "አውርድ", om: "Buusi", ti: "ኣውርድ", so: "Soo Deji", aa: "Oobis" },
    "Completed": { am: "ተጠናቅቋል", om: "Xumurame", ti: "ተዛዚሙ", so: "Dhammaaday", aa: "Gaba kale" },
    "No conversions yet.": { am: "ገና ምንም ለውጥ የለም።", om: "Jijjiirraan ammaatti hin jiru.", ti: "ክሳብ ሕጂ ምቕያር የለን።", so: "Weli wax beddel ah ma jiro.", aa: "Tonna milaag ma yan." },
    "Rows per page:": { am: "ረድፎች በገጽ፡", om: "Tarree fuula tokkootti:", ti: "መስርዕ ኣብ ገጽ፡", so: "Safafka boggiiba:", aa: "Saf galil:" },
    "Previous": { am: "ቀዳሚ", om: "Kan Duraa", ti: "ቀዳማይ", so: "Hore", aa: "Naharsi" },
    "Next": { am: "ቀጣይ", om: "Kan Itti Aanu", ti: "ቀጻሊ", so: "Xiga", aa: "Katay" },
    "↓ JPG": { am: "↓ JPG", om: "↓ JPG", ti: "↓ JPG", so: "↓ JPG", aa: "↓ JPG" },
    "↓ PDF": { am: "↓ PDF", om: "↓ PDF", ti: "↓ PDF", so: "↓ PDF", aa: "↓ PDF" },

    // PDF Download Page
    "Download Fayda PDF": { am: "የፋይዳ ፒዲኤፍ አውርድ", om: "PDF Fayda Buusi", ti: "ፒዲኤፍ ፋይዳ ኣውርድ", so: "Soo Deji PDF-ka Fayda", aa: "Fayda PDF Oobis" },

    // Deposit Page
    "Deposit Funds to Wallet": { am: "ወደ ቦርሳ ገንዘብ ያስገቡ", om: "Maallaqa Gara Boorsaa Galchi", ti: "ናብ ቦርሳ ገንዘብ ኣእቱ", so: "Lacag Ku Dhig Boorsada", aa: "Borsat Maalu Culus" },
    "View Deposit History →": { am: "የገንዘብ ማስገቢያ ታሪክ ይመልከቱ →", om: "Seenaa Galchii Ilaali →", ti: "ታሪኽ ምእታው ገንዘብ ርአ →", so: "Eeg Taariikhda Lacag-dhigista →", aa: "Maalu Culus Aydaadi Ubul →" },
    "1. Telebirr Accounts": { am: "1. የቴሌብር መለያዎች", om: "1. Herregaalee Telebirr", ti: "1. ኣካውንታት ቴሌብር", so: "1. Akoonnada Telebirr", aa: "1. Telebirr Akawuntitte" },
    "Selected Account Name & Number": { am: "የተመረጠ መለያ ስም እና ቁጥር", om: "Maqaa fi Lakkoofsa Herregaa", ti: "ስምን ቁጽርን ኣካውንት", so: "Magaca & Lambarka Akoonka", aa: "Akawunt Migaq kee Lakko" },
    "Account Name": { am: "የመለያ ስም", om: "Maqaa Herregaa", ti: "ስም ኣካውንት", so: "Magaca Akoonka", aa: "Akawunt Migaq" },
    "Numbers": { am: "ስልክ ቁጥሮች", om: "Lakkoofsota", ti: "ቁጽርታት", so: "Lambarada", aa: "Lakkoota" },
    "Copy": { am: "ቅዳ", om: "Garagalchi", ti: "ቅዳሕ", so: "Koobi", aa: "Kopi" },
    "2. Submit SMS or Reference": { am: "2. ኤስኤምኤስ ወይም ማመሳከሪያ ያስገቡ", om: "2. Ergaa SMS ykn Lakkoofsa Galchi", ti: "2. ኤስኤምኤስ ወይ መወከሲ ኣእቱ", so: "2. Geli SMS ama Tixraaca", aa: "2. SMS hinnay Reference Culus" },
    "PDF / Screenshots / FAN PDF: 10 ETB · FAN ID Card: 15 ETB": {
      am: "ፒዲኤፍ / ስክሪንሾት / FAN ፒዲኤፍ፡ 10 ብር · FAN ካርድ፡ 15 ብር",
      om: "PDF / Iskiriinii / FAN PDF: 10 ETB · Kaardii FAN: 15 ETB",
      ti: "ፒዲኤፍ / ስክሪንሾት / FAN ፒዲኤፍ፡ 10 ብር · FAN ካርድ፡ 15 ብር",
      so: "PDF / Sawirro / FAN PDF: 10 ETB · Kaarka FAN: 15 ETB",
      aa: "PDF / Iskiriin / FAN PDF: 10 ETB · FAN Kaardi: 15 ETB"
    },
    "Telebirr Transaction Number": { am: "የቴሌብር ግብይት ቁጥር", om: "Lakkoofsa Daldala Telebirr", ti: "ቁጽሪ ምንቅስቓስ ቴሌብር", so: "Lambarka Xawaaladda Telebirr", aa: "Telebirr Taamah Lakko" },
    "Paste full Telebirr SMS or only receipt number (e.g., DL728EJUWE)": {
      am: "ሙሉ የቴሌብር ኤስኤምኤስ ወይም የደረሰኝ ቁጥሩን ብቻ ይለጥፉ (ምሳሌ፡ DL728EJUWE)",
      om: "Ergaa SMS Telebirr guutuu ykn lakkoofsa nagahee qofa maxxansi (fkn. DL728EJUWE)",
      ti: "ምሉእ ኤስኤምኤስ ቴሌብር ወይ ቁጽሪ ቅብሊት ጥራይ ለጥፍ (ንኣብነት፡ DL728EJUWE)",
      so: "Ku dhaji SMS-ka Telebirr oo dhan ama lambarka rasiidka oo keliya (tusaale, DL728EJUWE)",
      aa: "Telebirr SMS inkih hinnay rasiid lakko dibuk kulus (fkn. DL728EJUWE)"
    },
    "Paste full Telebirr SMS or only receipt number (e.g., DL96CHDNOW)": {
      am: "ሙሉ የቴሌብር ኤስኤምኤስ ወይም የደረሰኝ ቁጥሩን ብቻ ይለጥፉ (ምሳሌ፡ DL96CHDNOW)",
      om: "Ergaa SMS Telebirr guutuu ykn lakkoofsa nagahee qofa maxxansi (fkn. DL96CHDNOW)",
      ti: "ምሉእ ኤስኤምኤስ ቴሌብር ወይ ቁጽሪ ቅብሊት ጥራይ ለጥፍ (ንኣብነት፡ DL96CHDNOW)",
      so: "Ku dhaji SMS-ka Telebirr oo dhan ama lambarka rasiidka oo keliya (tusaale, DL96CHDNOW)",
      aa: "Telebirr SMS inkih hinnay rasiid lakko dibuk kulus (fkn. DL96CHDNOW)"
    },
    "Auto-verifies amount & recipient (0920889688).": {
      am: "መጠኑን እና ተቀባዩን (0920889688) በራስ-ሰር ያረጋግጣል።",
      om: "Hanga maallaqaa fi fudhattuu (0920889688) ofumaan mirkaneessa.",
      ti: "መጠን ገንዘብን ተቐባልን (0920889688) ብባዕሉ የረጋግጽ።",
      so: "Si toos ah ayuu u xaqiijiyaa lacagta & qofka helay (0920889688).",
      aa: "Maalu kee beeyaa (0920889688) isi-kih asmatisa."
    },
    "Verify & Add Balance": { am: "አረጋግጥ እና ሂሳብ ጨምር", om: "Mirkaneessi fi Herrega Dabali", ti: "ኣረጋግጽን ሂሳብ ወስኽን", so: "Xaqiiji & Ku Dar Hadhaaga", aa: "Asmat kee Maalu Osos" },
    "No deposits yet.": { am: "ገና ምንም ገንዘብ አልገባም።", om: "Galchiin ammaatti hin jiru.", ti: "ክሳብ ሕጂ ዝኣተወ ገንዘብ የለን።", so: "Weli lacag laguma dhigin.", aa: "Tonna maalu ma culusina." },

    // Templates Page
    "ID Card Templates": { am: "የመታወቂያ ካርድ አብነቶች", om: "Unkaalee Kaardii Eenyummaa", ti: "ቅጥዕታት መንነት ካርድ", so: "Qaababka Kaarka Aqoonsiga", aa: "ID Kaardih Qaynitte" },
    "Select card template.": { am: "የካርድ አብነት ይምረጡ።", om: "Unka kaardii filadhu.", ti: "ቅጥዒ ካርድ ምረጽ።", so: "Dooro qaabka kaarka.", aa: "Kaardih qayna doorit." },
    "Selected": { am: "ተመርጧል", om: "Filatameera", ti: "ተመሪጹ", so: "La Doortay", aa: "Doorime" },
    "Select": { am: "ምረጥ", om: "Filadhu", ti: "ምረጽ", so: "Dooro", aa: "Doorit" },

    // Common buttons & modals
    "Close": { am: "ዝጋ", om: "Cufi", ti: "ዕጾ", so: "Xir", aa: "Alif" },
    "Save": { am: "አስቀምጥ", om: "Olkaa'i", ti: "ዓቅብ", so: "Kaydi", aa: "Daaqis" },
    "Cancel": { am: "ሰርዝ", om: "Haqi", ti: "ሰርዝ", so: "Jooji", aa: "Bayis" },
    "Send": { am: "ላክ", om: "Ergi", ti: "ስደድ", so: "Dir", aa: "Rub" },
    "Telegram Backup": { am: "የቴሌግራም ምትኬ", om: "Kuusaa Telegram", ti: "ቴሌግራም ምሕላው", so: "Kaydka Telegram", aa: "Telegram Daaqis" },
    "Transfer to Telegram": { am: "ወደ ቴሌግራም ላክ", om: "Gara Telegram Ergi", ti: "ናብ ቴሌግራም ስደድ", so: "U Dir Telegram", aa: "Telegramal Rub" },
    "Telegram Username": { am: "የቴሌግራም የተጠቃሚ ስም (Username)", om: "Maqaa Fayyadamaa Telegram", ti: "ስም ተጠቃሚ ቴሌግራም", so: "Magaca Isticmaalaha Telegram", aa: "Telegram Migaq" },
    "@username (e.g. Ermi1as)": { am: "@username (ምሳሌ፡ Ermi1as)", om: "@username (fkn. Ermi1as)", ti: "@username (ንኣብነት፡ Ermi1as)", so: "@username (tusaale Ermi1as)", aa: "@username (fkn. Ermi1as)" },
    "Send to Telegram": { am: "ወደ ቴሌግራም ላክ", om: "Gara Telegram Ergi", ti: "ናብ ቴሌግራም ስደድ", so: "U Dir Telegram", aa: "Telegramal Rub" },
    "Transfer Latest ID": { am: "የመጨረሻውን ካርድ ላክ", om: "Kaardii Dhihoo Ergi", ti: "ናይ መወዳእታ ካርድ ስደድ", so: "Dir Kaarkii Ugu Dambeeyay", aa: "Ellecaboh Kaardi Rub" },
    "✈ Send to Telegram": { am: "✈ ወደ ቴሌግራም ላክ", om: "✈ Gara Telegram Ergi", ti: "✈ ናብ ቴሌግራም ስደድ", so: "✈ U Dir Telegram", aa: "✈ Telegramal Rub" },
  "Send to Chat Box": { am: "ወደ ቻት ቦክስ ላክ", om: "Gara Chat Box Ergi", ti: "ናብ ቻት ቦክስ ስደድ", so: "U Dir Chat Box", aa: "Chat Boxal Rub" },
  "✈ Send to Chat Box": { am: "✈ ወደ ቻት ቦክስ ላክ", om: "✈ Gara Chat Box Ergi", ti: "✈ ናብ ቻት ቦክስ ስደድ", so: "✈ U Dir Chat Box", aa: "✈ Chat Boxal Rub" },
    "📤 Direct Share to Telegram": { am: "📤 በቀጥታ ወደ ቴሌግራም አጋራ", om: "📤 Kallattiin Gara Telegram Qoodi", ti: "📤 ብቐጥታ ናብ ቴሌግራም ኣካፍል", so: "📤 Si Toos ah ula Wadaag Telegram", aa: "📤 Telegramal Kurri" },
    "✈ Send": { am: "✈ ላክ", om: "✈ Ergi", ti: "✈ ስደድ", so: "✈ Dir", aa: "✈ Rub" },
    "✈ Send Official PDF to Telegram": { am: "✈ ኦፊሴላዊ PDF ወደ ቴሌግራም ላክ", om: "✈ PDF Ofiisaa Gara Telegram Ergi", ti: "✈ ኦፊሴላዊ PDF ናብ ቴሌግራም ስደድ", so: "✈ PDF Rasmiga ah u Dir Telegram", aa: "✈ PDF Telegramal Rub" },
    "Telegram": { am: "ቴሌግራም", om: "Telegram", ti: "ቴሌግራም", so: "Telegram", aa: "Telegram" },
    "Telegram Phone or @username": { am: "የቴሌግራም ስልክ ወይም @username", om: "Bilbila Telegram ykn @username", ti: "ናይ ቴሌግራም ስልኪ ወይ @username", so: "Telefoonka Telegram ama @username", aa: "Telegram Telefoon woy @username" },
    "Send Code to Telegram": { am: "ኮድ ወደ ቴሌግራም ላክ", om: "Koodii Gara Telegram Ergi", ti: "ኮድ ናብ ቴሌግራም ስደድ", so: "Koodhka u Dir Telegram", aa: "Kood Telegramal Rub" },
    "Verify & Sign In": { am: "አረጋግጥ እና ግባ", om: "Mirkaneessi & Seeni", ti: "ኣረጋግጽ እሞ እቶ", so: "Xaqiiji & Soo Gal", aa: "Diggoyis & Culus" },
    "Verify & Create Account": { am: "አረጋግጥ እና መለያ ፍጠር", om: "Mirkaneessi & Herrega Uumi", ti: "ኣረጋግጽ እሞ ኣካውንት ፍጠር", so: "Xaqiiji & Samee Akoon", aa: "Diggoyis & Akawunt Hada" },
    "Resend Code": { am: "ኮድ እንደገና ላክ", om: "Koodii Deebisii Ergi", ti: "ኮድ እንደገና ስደድ", so: "Dib u Dir Koodhka", aa: "Kood Qagitta Rub" },
    "👥 Help / Group": { am: "👥 እገዛ / ግሩፕ", om: "👥 Gargaarsa / Garee", ti: "👥 ሓገዝ / ጉጅለ", so: "👥 Caawimaad / Koox", aa: "👥 Catan / Gurup" },
    "▶ Open Bot Chat": { am: "▶ ቦቱን ክፈት", om: "▶ Botii Bani", ti: "▶ ቦት ክፈት", so: "▶ Fur Bot-ka", aa: "▶ Bot Fak" },
    "⬇ Merged A4 Mirrored (JPG)": { am: "⬇ A4 የተገለበጠ (JPG)", om: "⬇ A4 Garagalfame (JPG)", ti: "⬇ A4 ዝተገልበጠ (JPG)", so: "⬇ A4 Muraayad (JPG)", aa: "⬇ A4 Miror (JPG)" },
    "⬇ Merged A4 Mirrored (PDF)": { am: "⬇ A4 የተገለበጠ (PDF)", om: "⬇ A4 Garagalfame (PDF)", ti: "⬇ A4 ዝተገልበጠ (PDF)", so: "⬇ A4 Muraayad (PDF)", aa: "⬇ A4 Miror (PDF)" },
    "⬇ Merged A4 Normal (JPG)": { am: "⬇ A4 መደበኛ (JPG)", om: "⬇ A4 Idilee (JPG)", ti: "⬇ A4 ስሩዕ (JPG)", so: "⬇ A4 Caadi (JPG)", aa: "⬇ A4 Caadi (JPG)" },
    "⬇ Merged A4 Normal (PDF)": { am: "⬇ A4 መደበኛ (PDF)", om: "⬇ A4 Idilee (PDF)", ti: "⬇ A4 ስሩዕ (PDF)", so: "⬇ A4 Caadi (PDF)", aa: "⬇ A4 Caadi (PDF)" },
    "⬇ Merged A4 Mirrored (PNG)": { am: "⬇ A4 የተገለበጠ (PNG)", om: "⬇ A4 Garagalfame (PNG)", ti: "⬇ A4 ዝተገልበጠ (PNG)", so: "⬇ A4 Muraayad (PNG)", aa: "⬇ A4 Miror (PNG)" },
    "⬇ Merged A4 Normal (PNG)": { am: "⬇ A4 መደበኛ (PNG)", om: "⬇ A4 Idilee (PNG)", ti: "⬇ A4 ስሩዕ (PNG)", so: "⬇ A4 Caadi (PNG)", aa: "⬇ A4 Caadi (PNG)" },
    "⬇ Separate PNGs": { am: "⬇ የተለያዩ PNGs", om: "⬇ PNG Addaa Addaa", ti: "⬇ ዝተፈላለዩ PNGs", so: "⬇ PNG Gaar ah", aa: "⬇ Baxsa PNGs" },
    "⬇ Separate PDFs": { am: "⬇ የተለያዩ PDFs", om: "⬇ PDF Addaa Addaa", ti: "⬇ ዝተፈላለዩ PDFs", so: "⬇ PDF Gaar ah", aa: "⬇ Baxsa PDFs" },
    "No image": { am: "ምስል የለም", om: "Suuraan hin jiru", ti: "ምስሊ የለን", so: "Sawir ma jiro", aa: "Muuciso male" },
    "👁 Preview": { am: "👁 ቅድመ እይታ", om: "👁 Dura Daawwii", ti: "👁 ቅድመ ርእይቶ", so: "👁 Horu-eeg", aa: "👁 Ubul" },
    "● Color": { am: "● ከለር", om: "● Halluu", ti: "● ሕብሪ", so: "● Midab", aa: "● Midab" },
    "◑ B&W": { am: "◑ ጥቁር እና ነጭ", om: "◑ Gurraacha fi Adii", ti: "◑ ጸሊምን ጻዕዳን", so: "◑ Madow iyo Caddaan", aa: "◑ Data kee Qado" },
    "✦ Halo Bg": { am: "✦ ነጭ ዳራ (Halo)", om: "✦ Duubaa Adii (Halo)", ti: "✦ ጻዕዳ ድሕረባይታ", so: "✦ Halo Caddaan", aa: "✦ Qado Halo" },
    "Mirrored": { am: "የተገለበጠ", om: "Garagalfame", ti: "ዝተገልበጠ", so: "Muraayad", aa: "Miror" },
    "Normal": { am: "መደበኛ", om: "Idilee", ti: "ስሩዕ", so: "Caadi", aa: "Caadi" },
    "✏️ Edit": { am: "✏️ አርትዕ", om: "✏️ Gulaali", ti: "✏️ ኣርም", so: "✏️ Wax ka beddel", aa: "✏️ Gulaal" },
    "Edit ID Details": { am: "የመታወቂያ መረጃ አርትዕ", om: "Odeeffannoo Waraqaa Gulaali", ti: "ሓበሬታ መንነት ኣርም", so: "Wax ka beddel Xogta Aqoonsiga", aa: "Id Oyti Gulaal" },
    "👤 Change Name": { am: "👤 ስም ቀይር", om: "👤 Maqaa Jijjiiri", ti: "👤 ስም ቀይር", so: "👤 Beddel Magaca", aa: "👤 Migaq Beddel" },
    "🎂 Change Birth": { am: "🎂 የልደት ቀን ቀይር", om: "🎂 Guyyaa Dhalootaa Jijjiiri", ti: "🎂 ዕለተ ልደት ቀይር", so: "🎂 Beddel Taariikhda Dhalashada", aa: "🎂 Alaysa Ayro Beddel" },
    "🗺 Change Region": { am: "🗺 ክልል ቀይር", om: "🗺 Naannoo Jijjiiri", ti: "🗺 ክልል ቀይር", so: "🗺 Beddel Gobolka", aa: "🗺 Raakaakay Beddel" },
    "📍 Change Zone": { am: "📍 ዞን / ክፍለ ከተማ ቀይር", om: "📍 Godina / Kutaa Magaalaa Jijjiiri", ti: "📍 ዞባ / ክፍለ ከተማ ቀይር", so: "📍 Beddel Aagga / Degmada", aa: "📍 Zoone Beddel" },
    "🏠 Change Woreda": { am: "🏠 ወረዳ ቀይር", om: "🏠 Aanaa Jijjiiri", ti: "🏠 ወረዳ ቀይር", so: "🏠 Beddel Woreda", aa: "🏠 Woreda Beddel" },
    "☎️ Change Phone": { am: "☎️ ስልክ ቁጥር ቀይር", om: "☎️ Bilbila Jijjiiri", ti: "☎️ ስልኪ ቁጽሪ ቀይር", so: "☎️ Beddel Telefoonka", aa: "☎️ Telefoon Beddel" },
    "◀️ Back": { am: "◀️ ተመለስ", om: "◀️ Deebi'i", ti: "◀️ ተመለስ", so: "◀️ Dib u noqo", aa: "◀️ Uduur" },
    "✓ Save": { am: "✓ አስቀምጥ", om: "✓ Olkaa'i", ti: "✓ ዓቅብ", so: "✓ Kaydi", aa: "✓ Daacis" },
    "Download fee: 15 ETB": { am: "የማውረጃ ክፍያ: 15 ብር", om: "Kaffaltii buusuu: 15 ETB", ti: "ክፍሊት ምውራድ: 15 ብር", so: "Khidmadda soo dejinta: 15 ETB", aa: "Oobiso kaffalti: 15 ETB" },
    "Edit: 15 ETB": { am: "አርትዕ: 15 ብር", om: "Gulaali: 15 ETB", ti: "ኣርም: 15 ብር", so: "Edit: 15 ETB", aa: "Gulaal: 15 ETB" },
    "Edited · 15 ETB on download": { am: "ተስተካክሏል · 15 ብር ሲወርድ", om: "Gulaalame · 15 ETB yeroo buufamu", ti: "ተኣሪሙ · 15 ብር ክወርድ ከሎ", so: "La beddelay · 15 ETB marka la soo dejiyo", aa: "Gulaalime · 15 ETB oobisal" },
    "Code is sent to your Telegram bot chat (not SMS).": { am: "ኮዱ ወደ ቴሌግራም ቦት ይላካል (በSMS አይደለም)።", om: "Koodiin gara botii Telegram keessanii ergama (SMS miti).", ti: "ኮድ ናብ ቴሌግራም ቦት ይስደድ (ብSMS ኣይኮነን)።", so: "Koodhka waxaa lagu dirayaa bot-ka Telegram (ma aha SMS).", aa: "Kood Telegram botal rubsimah (SMS hinni)." },
    "✈ Continue with Telegram Mini App": { am: "✈ በቴሌግራም ሚኒ አፕ ቀጥል", om: "✈ Telegram Mini App tiin Itti Fufi", ti: "✈ ብቴሌግራም ሚኒ ኣፕ ቀጽል", so: "✈ Ku Sii Wad Telegram Mini App", aa: "✈ Telegram Mini Appil Soot" },
    "New here?": { am: "አዲስ ነዎት?", om: "Haaraa dhaa?", ti: "ሓዲሽ ዲኻ?", so: "Cusub miyaad tahay?", aa: "Qusba may?" },
    "Sent to Telegram ✓": { am: "ወደ ቴሌግራም ተልኳል ✓", om: "Gara Telegram ergameera ✓", ti: "ናብ ቴሌግራም ተላኢኹ ✓", so: "Waxaa loo diray Telegram ✓", aa: "Telegramal rubsime ✓" },
    "✈ Send All PNG Files": { am: "✈ ሁሉንም PNG ፋይሎች ላክ", om: "✈ Faayiloota PNG Hunda Ergi", ti: "✈ ኩሎም PNG ፋይላት ስደድ", so: "✈ Dir Dhammaan Faylasha PNG", aa: "✈ Inkih PNG Faayil Rub" },
    "📄 Send PDF Files": { am: "📄 PDF ፋይሎችን ላክ", om: "📄 Faayiloota PDF Ergi", ti: "📄 PDF ፋይላት ስደድ", so: "📄 Dir Faylasha PDF", aa: "📄 PDF Faayil Rub" },
    "🎁 Referral & Affiliate (50 ETB + 10%)": { am: "🎁 ሪፈራል እና አፊሊዬት (50 ብር + 10%)", om: "🎁 Afeerrii fi Affiliate (50 ETB + 10%)", ti: "🎁 ሪፈራልን ኣፊሊየይትን (50 ብር + 10%)", so: "🎁 Tixraac & Affiliate (50 ETB + 10%)", aa: "🎁 Referral & Affiliate (50 ETB + 10%)" },
    "Referral & Affiliate": { am: "ሪፈራል እና አፊሊዬት", om: "Afeerrii fi Affiliate", ti: "ሪፈራልን ኣፊሊየይትን", so: "Tixraac & Affiliate", aa: "Referral & Affiliate" },
    "Select Multiple Files": { am: "ብዙ ፋይሎችን ይምረጡ", om: "Faayiloota Hedduu Filadhu", ti: "ብዙሓት ፋይላት ምረጽ", so: "Dooro Faylal Badan", aa: "Mango Faayil Door" },
    "✓ Done": { am: "✓ ተጠናቋል", om: "✓ Xumurame", ti: "✓ ተዛዚሙ", so: "✓ Dhammaaday", aa: "✓ Gabaabate" },
    "Download JSON": { am: "JSON አውርድ", om: "JSON Buusi", ti: "JSON ኣውርድ", so: "Soo Deji JSON", aa: "JSON Oobis" },
    "Clear": { am: "አጽዳ", om: "Qulqulleessi", ti: "ኣጽሪ", so: "Nadiifi", aa: "Dug" },
    "+ Add More": { am: "+ ተጨማሪ ጨምር", om: "+ Dabalata Dabali", ti: "+ ተወሳኺ ወስኽ", so: "+ Ku Dar Kale", aa: "+ Osos" },
    "Lost FAN or FIN — Recover by Name & Phone": {
      am: "የጠፋ FAN ወይም FIN — በስም እና ስልክ ይመልሱ",
      om: "FAN ykn FIN Bade — Maqaa fi Bilbilaan Deebisi",
      ti: "ዝጠፍአ FAN ወይ FIN — ብስምን ስልክን ምለስ",
      so: "FAN ama FIN Lumay — Ku Soo Celi Magac & Taleefan",
      aa: "Bayte FAN hinnay FIN — Migaq kee Silkih Gacis"
    },
    "OTP verified ✓": { am: "OTP ተረጋግጧል ✓", om: "OTP mirkaneeffameera ✓", ti: "OTP ተረጋጊጹ ✓", so: "OTP waa la xaqiijiyay ✓", aa: "OTP asmate ✓" },
    "Fayda PDF downloaded ✓": { am: "የፋይዳ ፒዲኤፍ ወርዷል ✓", om: "PDF Fayda buufameera ✓", ti: "ፒዲኤፍ ፋይዳ ወሪዱ ✓", so: "PDF-ka Fayda waa la soo dejiyay ✓", aa: "Fayda PDF oobime ✓" },
    "ID card generated ✓": { am: "መታወቂያ ካርድ ተዘጋጅቷል ✓", om: "Kaardiin ID qophaa'eera ✓", ti: "መንነት ካርድ ተዳልዩ ✓", so: "Kaarka ID waa la sameeyay ✓", aa: "ID Kaardi bicisime ✓" },
    "Card PDF downloaded ✓": { am: "የካርድ ፒዲኤፍ ወርዷል ✓", om: "PDF Kaardii buufameera ✓", ti: "ፒዲኤፍ ካርድ ወሪዱ ✓", so: "PDF-ka Kaarka waa la soo dejiyay ✓", aa: "Kaardih PDF oobime ✓" },
    "Downloaded Normal Card PDF ✓": { am: "መደበኛ ካርድ ፒዲኤፍ ወርዷል ✓", om: "PDF Kaardii Idilee buufameera ✓", ti: "ልሙድ ካርድ ፒዲኤፍ ወሪዱ ✓", so: "PDF-ka Kaarka waa la soo dejiyay ✓", aa: "Kaardih PDF oobime ✓" },
    "Downloaded Merged A4 Mirrored PDF ✓": { am: "የተገለበጠ A4 ፒዲኤፍ ወርዷል ✓", om: "PDF A4 Garagalaa buufameera ✓", ti: "ዝተገልበጠ A4 ፒዲኤፍ ወሪዱ ✓", so: "PDF-ka A4 Muraayad waa la soo dejiyay ✓", aa: "Mirrored A4 PDF oobime ✓" }
  };

  // Dynamic pattern translators (for live text with numbers, amounts, counts, masked phones)
  const PATTERNS = [
    // Balance bar: "2105.00 ETB balance (210 conversions · 10 ETB/ID · FAN Card 15 ETB) · Spent 735.00 / 2840.00 ETB"
    {
      re: /^([\d.,]+)\s*ETB\s+balance\s*\((\d+)\s+conversions\s*·\s*([\d.,]+)\s*ETB\/ID\s*·\s*FAN\s+Card\s*([\d.,]+)\s*ETB\)\s*·\s*Spent\s*([\d.,]+)\s*\/\s*([\d.,]+)\s*ETB$/i,
      fn: (m, l) => ({
        am: `${m[1]} ብር ቀሪ ሂሳብ (${m[2]} ለውጦች · ${m[3]} ብር/ካርድ · FAN ካርድ ${m[4]} ብር) · ወጪ ${m[5]} / ${m[6]} ብር`,
        om: `Hafe ${m[1]} ETB (jijjiirraa ${m[2]} · ${m[3]} ETB/ID · Kaardii FAN ${m[4]} ETB) · Baasii ${m[5]} / ${m[6]} ETB`,
        ti: `${m[1]} ብር ቀሪ ሂሳብ (${m[2]} ምቕያር · ${m[3]} ብር/ካርድ · FAN ካርድ ${m[4]} ብር) · ወጻኢ ${m[5]} / ${m[6]} ብር`,
        so: `Hadhaa ${m[1]} ETB (${m[2]} beddel · ${m[3]} ETB/ID · Kaarka FAN ${m[4]} ETB) · Kharash ${m[5]} / ${m[6]} ETB`,
        aa: `Raqte ${m[1]} ETB (${m[2]} milaag · ${m[3]} ETB/ID · FAN Kaardi ${m[4]} ETB) · Yawqe ${m[5]} / ${m[6]} ETB`
      })[l]
    },
    // "balance (210 conversions · 10 ETB/ID · FAN Card 15 ETB) · Spent" (text node split around <b> tags in #cl)
    {
      re: /^balance\s*\((\d+)\s+conversions\s*·\s*([\d.,]+)\s*ETB\/ID\s*·\s*FAN\s+Card\s*([\d.,]+)\s*ETB\)\s*·\s*Spent$/i,
      fn: (m, l) => ({
        am: ` ቀሪ ሂሳብ (${m[1]} ለውጦች · ${m[2]} ብር/ካርድ · FAN ካርድ ${m[3]} ብር) · ወጪ `,
        om: ` hafe (jijjiirraa ${m[1]} · ${m[2]} ETB/ID · Kaardii FAN ${m[3]} ETB) · Baasii `,
        ti: ` ቀሪ ሂሳብ (${m[1]} ምቕያር · ${m[2]} ብር/ካርድ · FAN ካርድ ${m[3]} ብር) · ወጻኢ `,
        so: ` hadhaa (${m[1]} beddel · ${m[2]} ETB/ID · Kaarka FAN ${m[3]} ETB) · Kharash `,
        aa: ` raqte (${m[1]} milaag · ${m[2]} ETB/ID · FAN Kaardi ${m[3]} ETB) · Yawqe `
      })[l]
    },
    // FAN digit counter: "4/16 digits — FAN must be 16 digits."
    {
      re: /^(\d+)\/16\s+digits\s*—\s*FAN\s+must\s+be\s+16\s+digits\.?$/i,
      fn: (m, l) => ({
        am: `${m[1]}/16 አሃዝ — FAN 16 አሃዝ መሆን አለበት።`,
        om: `Dijitii ${m[1]}/16 — FAN dijitii 16 ta'uu qaba.`,
        ti: `${m[1]}/16 ኣሃዝ — FAN 16 ኣሃዝ ክኸውን ኣለዎ።`,
        so: `${m[1]}/16 lambar — FAN waa inuu ahaadaa 16 lambar.`,
        aa: `${m[1]}/16 lakko — FAN 16 lakko yakkem faxximta.`
      })[l]
    },
    // Step 2 OTP sent to masked phone
    {
      re: /^OTP\s+sent\s+to\s+(.+?)\s*—\s*enter\s+the\s+6-digit\s+code\.?$/i,
      fn: (m, l) => ({
        am: `OTP ወደ ${m[1]} ተልኳል — ባለ 6-አሃዝ ኮዱን ያስገቡ።`,
        om: `OTP gara ${m[1]} ergameera — koodii dijitii 6 galchi.`,
        ti: `OTP ናብ ${m[1]} ተሰዲዱ — 6-ኣሃዝ ኮድ ኣእቱ።`,
        so: `OTP waxaa loo diray ${m[1]} — geli koodhka 6-lambar.`,
        aa: `OTP ${m[1]} fan rubime — 6-lakkoh kood culus.`
      })[l]
    },
    // Step 3 buttons: "✦ ID Card (15 ETB)" / "✦ ID Card (+5 ETB)"
    {
      re: /^✦\s*ID\s+Card\s*\((\+?[\d.,]+)\s*ETB\)$/i,
      fn: (m, l) => ({
        am: `✦ መታወቂያ ካርድ (${m[1]} ብር)`,
        om: `✦ Kaardii ID (${m[1]} ETB)`,
        ti: `✦ መንነት ካርድ (${m[1]} ብር)`,
        so: `✦ Kaarka ID (${m[1]} ETB)`,
        aa: `✦ ID Kaardi (${m[1]} ETB)`
      })[l]
    },
    // "⬇ Download PDF (10 ETB)" / "⬇ Download Fayda PDF (10 ETB)"
    {
      re: /^⬇\s*Download\s+(Fayda\s+)?PDF\s*\((\+?[\d.,]+)\s*ETB\)$/i,
      fn: (m, l) => ({
        am: `⬇ ${m[1] ? "ፋይዳ " : ""}ፒዲኤፍ አውርድ (${m[2]} ብር)`,
        om: `⬇ PDF ${m[1] ? "Fayda " : ""}Buusi (${m[2]} ETB)`,
        ti: `⬇ ${m[1] ? "ፋይዳ " : ""}ፒዲኤፍ ኣውርድ (${m[2]} ብር)`,
        so: `⬇ Soo Deji ${m[1] ? "Fayda " : ""}PDF (${m[2]} ETB)`,
        aa: `⬇ ${m[1] ? "Fayda " : ""}PDF Oobis (${m[2]} ETB)`
      })[l]
    },
    // Order in Mirrored A4 buttons
    {
      re: /^🖼\s*Download\s+Mirrored\s+A4\s+JPG\s*\((.+)\)$/i,
      fn: (m, l) => ({
        am: `🖼 የተገለበጠ A4 JPG አውርድ (${m[1]})`,
        om: `🖼 A4 Garagalaa JPG Buusi (${m[1]})`,
        ti: `🖼 ዝተገልበጠ A4 JPG ኣውርድ (${m[1]})`,
        so: `🖼 Soo Deji A4 Muraayad JPG (${m[1]})`,
        aa: `🖼 Mirrored A4 JPG Oobis (${m[1]})`
      })[l]
    },
    {
      re: /^📄\s*Download\s+Mirrored\s+A4\s+PDF\s*\((.+)\)$/i,
      fn: (m, l) => ({
        am: `📄 የተገለበጠ A4 PDF አውርድ (${m[1]})`,
        om: `📄 A4 Garagalaa PDF Buusi (${m[1]})`,
        ti: `📄 ዝተገልበጠ A4 PDF ኣውርድ (${m[1]})`,
        so: `📄 Soo Deji A4 Muraayad PDF (${m[1]})`,
        aa: `📄 Mirrored A4 PDF Oobis (${m[1]})`
      })[l]
    },
    {
      re: /^◑\s*B&W\s+Mirrored\s+A4\s+JPG\s*\((.+)\)$/i,
      fn: (m, l) => ({
        am: `◑ ጥቁርና ነጭ A4 JPG (${m[1]})`,
        om: `◑ Gurraacha A4 JPG (${m[1]})`,
        ti: `◑ ጸሊምን ጻዕዳን A4 JPG (${m[1]})`,
        so: `◑ Madow A4 JPG (${m[1]})`,
        aa: `◑ Data A4 JPG (${m[1]})`
      })[l]
    },
    {
      re: /^📑\s*B&W\s+Mirrored\s+A4\s+PDF\s*\((.+)\)$/i,
      fn: (m, l) => ({
        am: `📑 ጥቁርና ነጭ A4 PDF (${m[1]})`,
        om: `📑 Gurraacha A4 PDF (${m[1]})`,
        ti: `📑 ጸሊምን ጻዕዳን A4 PDF (${m[1]})`,
        so: `📑 Madow A4 PDF (${m[1]})`,
        aa: `📑 Data A4 PDF (${m[1]})`
      })[l]
    },
    // File counter: "0/1 PDFs selected (multi-select supported)" / "0/3 images selected (multi-select supported)"
    {
      re: /^(\d+)\/(\d+)\s+(PDFs?|images?)\s+selected\s*\(multi-select\s+supported\)$/i,
      fn: (m, l) => ({
        am: `${m[1]}/${m[2]} ተመርጠዋል (ብዙ መምረጥ ይቻላል)`,
        om: `${m[1]}/${m[2]} filatameera (hedduu filachuun ni danda'ama)`,
        ti: `${m[1]}/${m[2]} ተመሪጹ (ብዙሕ ምምራጽ ይከኣል)`,
        so: `${m[1]}/${m[2]} la doortay (dhowr waa la dooran karaa)`,
        aa: `${m[1]}/${m[2]} doorime (maggo doorituh duddinta)`
      })[l]
    },
    {
      re: /^(\d+)\s+PDFs?\s+selected\s*\(5-in-1\s+A4\s+Groups\)$/i,
      fn: (m, l) => ({
        am: `${m[1]} ፒዲኤፎች ተመርጠዋል (5-በ-1 A4)`,
        om: `PDF ${m[1]} filatameera (A4 5-tokkotti)`,
        ti: `${m[1]} ፒዲኤፍ ተመሪጹ (5-ብ-1 A4)`,
        so: `${m[1]} PDF la doortay (5-in-1 A4)`,
        aa: `${m[1]} PDF doorime (5-in-1 A4)`
      })[l]
    },
    {
      re: /^Convert\s+All\s+(\d+)\s+PDFs\s*\(5-in-1\s+A4\s+Groups\)$/i,
      fn: (m, l) => ({
        am: `ሁሉንም ${m[1]} ፒዲኤፎች ቀይር (5-በ-1 A4)`,
        om: `PDF ${m[1]} Hunda Jijjiiri (A4 5-tokkotti)`,
        ti: `ኩሉ ${m[1]} ፒዲኤፍ ቀይር (5-ብ-1 A4)`,
        so: `Beddel Dhammaan ${m[1]} PDF (5-in-1 A4)`,
        aa: `Inkih ${m[1]} PDF Milaag (5-in-1 A4)`
      })[l]
    },
    // History pagination & selection: "Page 1 of 3", "Row 1", "Selected:"
    {
      re: /^Page\s+(\d+)\s+of\s+(\d+)$/i,
      fn: (m, l) => ({
        am: `ገጽ ${m[1]} ከ ${m[2]}`,
        om: `Fuula ${m[1]} / ${m[2]}`,
        ti: `ገጽ ${m[1]} ካብ ${m[2]}`,
        so: `Bogga ${m[1]} ee ${m[2]}`,
        aa: `Gal ${m[1]} / ${m[2]}`
      })[l]
    },
    {
      re: /^Row\s+(\d+)$/i,
      fn: (m, l) => ({
        am: `ረድፍ ${m[1]}`,
        om: `Tarree ${m[1]}`,
        ti: `መስርዕ ${m[1]}`,
        so: `Saf ${m[1]}`,
        aa: `Saf ${m[1]}`
      })[l]
    },
    {
      re: /^Selected:$/i,
      fn: (_m, l) => ({ am: "የተመረጠ፡", om: "Filatame:", ti: "ዝተመርጸ፡", so: "La doortay:", aa: "Doorime:" })[l]
    },
    // Deposit box summary: "PDF / Screenshots / FAN PDF = 10 ETB · FAN ID Card = 15 ETB"
    {
      re: /^PDF\s*\/\s*Screenshots\s*\/\s*FAN\s*PDF\s*=\s*([\d.,]+)\s*ETB\s*·\s*FAN\s*ID\s*Card\s*=\s*([\d.,]+)\s*ETB$/i,
      fn: (m, l) => ({
        am: `ፒዲኤፍ / ስክሪንሾት / FAN ፒዲኤፍ = ${m[1]} ብር · FAN ካርድ = ${m[2]} ብር`,
        om: `PDF / Iskiriinii / FAN PDF = ${m[1]} ETB · Kaardii FAN = ${m[2]} ETB`,
        ti: `ፒዲኤፍ / ስክሪንሾት / FAN ፒዲኤፍ = ${m[1]} ብር · FAN ካርድ = ${m[2]} ብር`,
        so: `PDF / Sawirro / FAN PDF = ${m[1]} ETB · Kaarka FAN = ${m[2]} ETB`,
        aa: `PDF / Iskiriin / FAN PDF = ${m[1]} ETB · FAN Kaardi = ${m[2]} ETB`
      })[l]
    },
    // Toasts: "Number copied: 0920889688"
    {
      re: /^Number\s+copied:\s*(.+)$/i,
      fn: (m, l) => ({
        am: `ቁጥሩ ተቀድቷል፡ ${m[1]}`,
        om: `Lakkoofsi garagalfameera: ${m[1]}`,
        ti: `ቁጽሪ ተቐዲሑ፡ ${m[1]}`,
        so: `Lambarka waa la koobiyay: ${m[1]}`,
        aa: `Lakko kopime: ${m[1]}`
      })[l]
    }
  ];

  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE", "SVG", "CANVAS", "OPTION"]);
  const SKIP_IDS = new Set(["av-email", "av-short", "av-init", "lang", "tpl-opt", "tpl-btn-label", "av-dm-badge", "dm-menu-badge", "ht"]);
  const origNodeText = new WeakMap();

  let currentLang = "en";
  try {
    const saved = JSON.parse(localStorage.getItem("lang") || "null");
    if (typeof saved === "string" && SUPPORTED.includes(saved)) currentLang = saved;
  } catch (_) {
    try {
      const raw = localStorage.getItem("lang");
      if (raw && SUPPORTED.includes(raw)) currentLang = raw;
    } catch (__) {}
  }

  function translateString(raw, lang) {
    if (!raw || typeof raw !== "string") return raw;
    if (!lang || lang === "en") return raw;
    const leadMatch = raw.match(/^\s*/);
    const trailMatch = raw.match(/\s*$/);
    const lead = leadMatch ? leadMatch[0] : "";
    const trail = trailMatch ? trailMatch[0] : "";
    const core = raw.trim();
    if (!core) return raw;

    const hit = DICT[core];
    if (hit && hit[lang]) return lead + hit[lang] + trail;

    for (let i = 0; i < PATTERNS.length; i++) {
      const m = core.match(PATTERNS[i].re);
      if (m) {
        const rep = PATTERNS[i].fn(m, lang);
        if (rep) return lead + rep + trail;
      }
    }
    return raw;
  }

  function shouldSkipElement(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.id && SKIP_IDS.has(el.id)) return true;
    if (el.hasAttribute && el.hasAttribute("data-no-i18n")) return true;
    // Skip personal FCN/filename column in History table
    if (el.tagName === "TD" && el.parentElement && el.parentElement.parentElement && el.parentElement.parentElement.id === "hb") {
      const idx = Array.prototype.indexOf.call(el.parentElement.children, el);
      if (idx === 1 || idx === 2) return true;
    }
    return false;
  }

  let _applying = false;

  function applyToTree(root, lang) {
    if (!root || _applying) return;
    _applying = true;
    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (node.nodeType === 1) {
            return shouldSkipElement(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
          }
          if (node.nodeType === 3) {
            const pe = node.parentElement;
            if (!pe || shouldSkipElement(pe)) return NodeFilter.FILTER_REJECT;
            return node.nodeValue && node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_SKIP;
        }
      });

      let cur;
      while ((cur = walker.nextNode())) {
        if (cur.nodeType === 3) {
          let src = origNodeText.get(cur);
          if (src === undefined) {
            src = cur.nodeValue;
            origNodeText.set(cur, src);
          } else if (lang !== "en" && cur.nodeValue !== translateString(src, currentLang) && cur.nodeValue !== src) {
            // Dynamic JS replaced the text node with a new English value — capture fresh English source!
            src = cur.nodeValue;
            origNodeText.set(cur, src);
          }
          const nextVal = lang === "en" ? src : translateString(src, lang);
          if (cur.nodeValue !== nextVal) cur.nodeValue = nextVal;
        } else if (cur.nodeType === 1) {
          // Translate nav links via data-* attributes if present
          if (cur.tagName === "A" && cur.dataset && cur.dataset.en) {
            const sp = cur.querySelector("span");
            if (sp) {
              const target = cur.dataset[lang] || translateString(cur.dataset.en, lang) || cur.dataset.en;
              if (sp.textContent !== target) sp.textContent = target;
            }
          }
          // Translate placeholder attribute
          if (cur.hasAttribute("placeholder")) {
            let origPh = cur.getAttribute("data-i18n-ph");
            if (origPh === null) {
              origPh = cur.getAttribute("placeholder") || "";
              cur.setAttribute("data-i18n-ph", origPh);
            }
            const nextPh = lang === "en" ? origPh : translateString(origPh, lang);
            if (cur.getAttribute("placeholder") !== nextPh) cur.setAttribute("placeholder", nextPh);
          }
          // Translate title attribute
          if (cur.hasAttribute("title")) {
            let origTi = cur.getAttribute("data-i18n-ti");
            if (origTi === null) {
              origTi = cur.getAttribute("title") || "";
              cur.setAttribute("data-i18n-ti", origTi);
            }
            const nextTi = lang === "en" ? origTi : translateString(origTi, lang);
            if (cur.getAttribute("title") !== nextTi) cur.setAttribute("title", nextTi);
          }
        }
      }
    } finally {
      _applying = false;
    }
  }

  function applyLanguage(lang) {
    const clean = SUPPORTED.includes(lang) ? lang : "en";
    currentLang = clean;
    try { document.documentElement.lang = clean; } catch (_) {}
    const sel = document.getElementById("lang");
    if (sel && sel.value !== clean) sel.value = clean;
    const lSel = document.getElementById("login-lang");
    if (lSel && lSel.value !== clean) lSel.value = clean;
    if (document.body) applyToTree(document.body, clean);
  }

  window.faydaTranslate = (str, lang) => translateString(str, lang || currentLang);
  window.faydaGetLang = () => currentLang;
  window.faydaApplyLanguage = applyLanguage;

  // Debounced MutationObserver keeps ALL dynamic JS renders (balance, OTP steps, modals, toasts, history) translated!
  let _rafId = 0;
  function scheduleApply() {
    if (_applying || currentLang === "en" || _rafId) return;
    _rafId = requestAnimationFrame(() => {
      _rafId = 0;
      if (document.body && currentLang !== "en") applyToTree(document.body, currentLang);
    });
  }

  function startObserver() {
    if (!document.body || typeof MutationObserver === "undefined") return;
    const obs = new MutationObserver((muts) => {
      if (_applying || currentLang === "en") return;
      for (let i = 0; i < muts.length; i++) {
        const m = muts[i];
        if (m.type === "childList" && m.addedNodes && m.addedNodes.length) {
          scheduleApply();
          return;
        }
        if (m.type === "characterData") {
          scheduleApply();
          return;
        }
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    if (currentLang !== "en") applyLanguage(currentLang);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver);
  } else {
    startObserver();
  }
})();
