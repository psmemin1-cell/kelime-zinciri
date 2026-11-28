# Lisanslar

## Kelime kaynakları

### Zemberek-NLP — `master-dictionary.dict`
- Kaynak: https://github.com/ahmetaa/zemberek-nlp (`morphology/src/main/resources/tr/master-dictionary.dict`)
- Lisans: Apache License 2.0 — tam metin `scripts/sources/apache-2.0.txt` ve uygulamadaki **Lisanslar** ekranında.
- Telif: Copyright 2018 Ahmet A. Akın, Mehmet D. Akın
- Değişiklikler: özel isim, kısaltma, noktalama, ikileme, ünlem, birleşik ve çok kelimeli maddeler ayıklandı; yalnızca 29 Türkçe harfli 4–6 harfli maddeler alındı, büyük harfe çevrildi.

### hermitdave/FrequencyWords — `tr_50k.txt`
- Kaynak: https://github.com/hermitdave/FrequencyWords (`content/2018/tr/tr_50k.txt`, OpenSubtitles 2018)
- Kod lisansı: MIT — Copyright (c) 2016 Hermit Dave (tam metin `scripts/sources/FrequencyWords-LICENSE.txt`)
- İçerik lisansı (proje README'sine göre): **CC BY-SA 4.0** — https://creativecommons.org/licenses/by-sa/4.0/

### Türetilen kelime havuzları
`assets/words/answers.json` ve `assets/words/allowed.json` yukarıdaki kaynaklardan `scripts/build-wordlists.ts`
ile üretilmiştir ve **CC BY-SA 4.0** ile paylaşılır (Zemberek'in Apache 2.0 bildirimi korunarak).
`assets/words/blocklist.txt` bu projeye aittir.

## Kelime anlamları
"Anlamını gör" yalnızca istek üzerine, tek kelimelik sorguyla https://sozluk.gov.tr (TDK Güncel Türkçe Sözlük)
adresinden alınır ve cihazda önbelleklenir. Toplu çekme, önceden indirme veya gömme yoktur.

## Marka
"Wordle", The New York Times Company'nin tescilli markasıdır. Kelime Zinciri'nin onunla bir bağı yoktur;
kod, tasarım ve kelime listeleri sıfırdan hazırlanmıştır.
