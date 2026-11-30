# Kararlar

Prompt'ta karşılığı olmayan veya ortam nedeniyle değişen her karar, tek satır.

- **Depo yeri:** proje önce `psmemin1-cell/games` deposunun `kelime-zinciri/` alt klasöründe geliştirildi, sonra geçmişiyle birlikte (git subtree split) bu ayrı, herkese açık depoya taşındı. CI iş akışı `.github/workflows/android.yml`.
- **Expo SDK 58** (npm `latest`, 58.1.0), React Native 0.88, Reanimated 4.7 (+ react-native-worklets), yeni mimari açık.
- **Rotalar kökte `app/`:** prompt'taki dosya yapısı izlendi (şablonun `src/app/` düzeni yerine).
- **Paket adı:** `com.psmemin1cell.kelimezinciri` (GitHub kullanıcı adından, Android paket adı kurallarına uyacak şekilde tiresiz).
- **APK'yı GitHub Actions üretiyor ve depoya geri commit'liyor:** bu çalışma ortamında Android SDK/NDK indirilemiyor (`dl.google.com` engelli) ve `expo.dev` erişilemez (EAS kullanılamaz). İş akışı APK'yı derler, artifact olarak yükler, 50 MB altındaysa `release/` içine commit'ler (`[skip ci]`).
- **CI:** iş akışı `main`'de, yalnızca uygulama dosyaları değişince çalışır (belgeler APK'yı yeniden üretmez, depo şişmez).
- **ABI:** APK `arm64-v8a` + `armeabi-v7a` içerir (x86/x86_64 emülatör ABI'leri boyut için çıkarıldı). R8 küçültme ve kaynak küçültme açık.
- **İmza:** CI'daki release APK, Expo şablonunun debug anahtarıyla imzalanır (prompt'ta izin verildiği gibi; Play Store'a yüklenemez). Gerçek yayın için `eas credentials` ile keystore üretilip yedeklenmeli.
- **Gerekli "normal" izinler:** Manifestte INTERNET dışında `VIBRATE` (expo-haptics) ve `ACCESS_NETWORK_STATE` (expo-network, "internet yoksa Anlamını gör görünmez" için) kalıyor; ikisi de kurulumda otomatik verilen, kullanıcıya istem göstermeyen izinlerdir. Diğer varsayılan izinler `blockedPermissions` ile engellendi.
- **FrequencyWords lisansı:** proje kodu MIT, ama README'ye göre sıklık listeleri (içerik) **CC BY-SA 4.0**. Bu yüzden `assets/words/answers.json` ve `allowed.json` CC BY-SA 4.0 ile sunuluyor; Lisanslar ekranı ve LICENSES.md bunu belirtiyor.
- **Zemberek sözlüğünde `Prop`/`Abbrv` etiketli madde yok** (bu sürüm özel isim içermiyor); filtre yine de uygulanıyor. Etiketler `[P:Noun, Prop]` biçiminde de yakalanıyor.
- **Birleşik yazımlar:** `CompoundP3sg` veya `Roots:` taşıyan maddeler sözlük tarafında atıldı; sıklık listesinden gerçek kullanım formu olarak kabul havuzuna girebilirler.
- **Havuz sayıları prompt'takinden biraz düşük** (4 harf 703 / 716): birleşik maddeler ve blocklist düşüldü.
- **Kabul havuzu:** `tr_50k` listesinin tamamı freq ≥ 100 olduğu için 50 bin formun 4–6 harfli, 29 harfli olanları ekleniyor (özel isim formları da dahil; tahmin olarak kabul edilmeleri zararsız).
- **Mastar sınırı:** `inf ≤ 0,15 / 0,85 × mastar-olmayan` ile hesaplanıyor; sınırı aşan mastarlar sıklığa göre en az kullanılanlardan başlayarak yalnız kabul havuzunda kalıyor. Mevcut listelerde sınır aşılmıyor (6 harfte %8,8).
- **Cevap her zaman kabul edilir:** uzak günlük dosyadan gelen bir cevap yerel kabul havuzunda olmasa bile oyuncu onu yazabilsin diye.
- **Süresi dolan satır:** `guesses` içine boş dize (`''`) ve tamamen gri işaret dizisi olarak yazılıyor.
- **Uygulama öldürülünce süre:** `Run` tipine isteğe bağlı `guessElapsedMs` eklendi; arka plana alınırken kaydedilir, açılışta sayaç oradan devam eder (sıfırlanarak bedava süre kazanılmasın).
- **Uygulama kutlama/gösterim sırasında öldürülürse** kelime bitmiş ama ilerlenmemiş kayıt açılışta otomatik ilerletilir.
- **"Anlamını gör" sonuç sayfasında:** kelime başına buton sonuç listesinde. Oyun içindeki 0,9 sn kutlama ve 2 sn gösterim, bir buton için çok kısa olduğundan orada buton yok.
- **İnternet yoksa buton görünmez**; ama önbellekte anlamı olan kelimede çevrimdışı da görünür.
- **Klavye dokunma alanı:** 11 tuşlu satır 360 dp'de 11 × 44 = 484 dp gerektirir, sığmaz. Bu yüzden her tuşun dokunma alanı hücrenin tamamı (boşluksuz, ~32 dp × 54 dp); yükseklik 44 dp'nin üstünde, görsel kutu içte daha küçük.
- **İşaret glifleri:** dolu üçgen `▲` (tam isabet) ve içi boş üçgen `△` (yer değiştirmiş) kutunun sağ üst köşesinde, her modda; klavye tuşlarında da küçük boyda.
- **Zorluk kilidi:** ayarlarda zorluk, devam eden günlük *veya* serbest tur varken pasif. Ana ekrandaki "Yeni serbest tur" yarım serbest turu bırakmaya izin veriyor.
- **İstatistik sekmeleri:** Süresiz / Süreli (Rahat, Zorlu ayrı) × Günlük / Serbest. Streak mod başına ayrı tutuluyor.
- **Günlük tur tek:** günde bir günlük tur var, modu tur başlarken seçili zorluktur.
- **SHA-256 bağımlılıksız TS ile** yazıldı (Node ve testlerle aynı kod; `expo-crypto` gerekmedi).
- **Paylaşım** `expo-clipboard` ile panoya kopyalar; serbest oyunda başlık "Serbest oyun".
- **Uzak adresler** derleme anında `KZ_DAILY_BASE_URL` ve `KZ_WORDLIST_VERSION_URL` ortam değişkenlerinden `app.config.ts`'e girer; boşsa (varsayılan) online kısım tamamen kapalı.
- **Testler Vitest ile** (saf mantık; I/O `WordlistIO` arayüzüyle enjekte ediliyor). Arayüz web derlemesi üzerinde Playwright ile 360×640'ta uçtan uca denendi.
- **Yasak çağrılar:** ESLint `no-restricted-properties` (toUpperCase/toLowerCase/toLocale*/localeCompare) ve `TextInput` importu yasak; ayrıca `tests/source-scan.test.ts` aynı şeyi grep ile doğruluyor.
- **APK boyutu 43 MB (30 MB üstü):** kelime listeleri değil, iki ABI için yerel kütüphaneler belirleyici: `libreactnative.so` (7,0 + 5,0 MB), `libhermesvm.so` (2,7 + 1,9 MB), `libreanimated.so` ve worklets; `classes.dex` 5,4 MB, JS paketi 3,3 MB (listeler dahil). Liste sıkıştırmaya ölçüm sonucu gerek görülmedi. Yalnız `arm64-v8a` derlemek ~25 MB'a indirir; eski 32 bit telefonları dışlamamak için yapılmadı.
- **Manifestte görünen `DUMP` ve `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`** izin istemi değildir: ilki androidx profileinstaller alıcısını koruyan izin, ikincisi androidx.core'un uygulamanın kendisi için tanımladığı imza izni.

## 1.1.0

- **Tahmin hakkı her uzunlukta 6** (kullanıcı isteği; prompt'taki "hak = harf sayısı" kuralının yerine). Puan formülü aynı, kalan hak artık 6'dan sayılır. Eski kayıtlardaki bitmiş kelimeler olduğu gibi kalır.
- **Klavye:** ↵ alt satırın sol ucunda (vurgu renginde), ⌫ sağ ucunda; ikisi arasında 8 harf var.
- **Kullanılmış harf:** kelimede olmayan harfin tuşu zemine karışan soluk renge döner, harfin üstü çizilir ve kesik çerçeve alır. Bu bilerek düşük kontrastlı (devre dışı tuş görünümü); harf hâlâ okunur ve basılabilir.
- **Ayarlardan "Kelime listesi" bölümü kaldırıldı:** güncelleme açılışta ve uygulama öne her geldiğinde, en fazla günde bir kez, sessizce yapılır. Ayarların altında yalnızca sürüm bilgisi yazar.
- **Yayın yeri:** `npm run words`, `online/wordlist/` altına manifest ve listeleri yazar; içerik değişince sürüm otomatik artar. Varsayılan adres bu deponun `main` dalındaki raw dosyaları. Depo gizli olduğu sürece bu adres uygulamaya kapalı, güncelleme sessizce atlanır.
- **Eski APK kaldırıldı:** `release/` klasöründe yalnızca güncel sürüm durur (eski APK git geçmişinde). Aynı debug anahtarıyla imzalandığı için 1.1.0, 1.0.0'ın üstüne veriler silinmeden kurulur.

## 1.1.1

- **Ayrı depo:** otomatik liste güncellemesi artık bu herkese açık deponun `main` dalındaki `online/wordlist/` dosyalarını okuyor; önceki gizli depo adresi uygulamaya kapalıydı. Oyun kuralları 1.1.0 ile aynı.
