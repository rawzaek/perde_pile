// test.js
// Çalıştırmak için terminalde: node test.js
// Hesap sonuçlarını elle hesaplanmış beklenen değerlerle karşılaştırır.

const { hesapla } = require("./js/hesap.js");

const ornekler = [
  { girdi: [200, 80],  beklenen: { pileSayisi: 6,  pileOlcusu: 30, pileYarisi: 15,   pileAraligi: 4,   kenarBosluk: 0,    bitmisDeger: 80 } },
  { girdi: [181, 80],  beklenen: { pileSayisi: 5,  pileOlcusu: 30, pileYarisi: 15,   pileAraligi: 7.5, kenarBosluk: 0.5,  bitmisDeger: 81 } },
  { girdi: [110, 50],  beklenen: { pileSayisi: 3,  pileOlcusu: 30, pileYarisi: 15,   pileAraligi: 5,   kenarBosluk: 5,    bitmisDeger: 50 } },
  { girdi: [190, 80],  beklenen: { pileSayisi: 5,  pileOlcusu: 33, pileYarisi: 16.5, pileAraligi: 6,   kenarBosluk: 0.5,  bitmisDeger: 80 } },
  { girdi: [400, 202], beklenen: { pileSayisi: 11, pileOlcusu: 27, pileYarisi: 13.5, pileAraligi: 8.5, kenarBosluk: 9,    bitmisDeger: 202 } },
  { girdi: [203, 83],  beklenen: { pileSayisi: 6,  pileOlcusu: 30, pileYarisi: 15,   pileAraligi: 4.5, kenarBosluk: 0.25, bitmisDeger: 83 } }
];

let hataSayisi = 0;

for (const { girdi, beklenen } of ornekler) {
  const sonuc = hesapla(girdi[0], girdi[1]);
  const farklar = [];
  if (!sonuc.tamam) {
    farklar.push("hesap başarısız: " + sonuc.hata);
  } else {
    for (const anahtar in beklenen) {
      if (sonuc[anahtar] !== beklenen[anahtar]) {
        farklar.push(`${anahtar}: beklenen ${beklenen[anahtar]}, çıkan ${sonuc[anahtar]}`);
      }
    }
  }
  if (farklar.length === 0) {
    console.log(`TAMAM  ${girdi[0]} / ${girdi[1]}`);
  } else {
    hataSayisi++;
    console.log(`HATA   ${girdi[0]} / ${girdi[1]}  ->  ${farklar.join("; ")}`);
  }
}

// Çözüm olmayan örnek: 110 / 40
const yok = hesapla(110, 40);
const o = yok.oneriler;
const oneriDogru =
  yok.tamam === false &&
  o.kumas.asagi === 107 && o.kumas.yukari === 111 &&
  o.bitis.asagi === 39 && o.bitis.yukari === 43;
if (oneriDogru) {
  console.log("TAMAM  110 / 40 (çözüm yok, öneriler: S 107/111, E 39/43)");
} else {
  hataSayisi++;
  console.log("HATA   110 / 40  ->  " + JSON.stringify(yok));
}

// Girdi hataları
for (const [ad, sonuc] of [
  ["bitiş >= başlangıç", hesapla(80, 80)],
  ["sayı değil (NaN)", hesapla(NaN, 80)],
  ["sıfır", hesapla(0, 0)]
]) {
  if (sonuc.tamam === false && typeof sonuc.hata === "string") {
    console.log(`TAMAM  ${ad} -> "${sonuc.hata}"`);
  } else {
    hataSayisi++;
    console.log(`HATA   ${ad} -> hata mesajı beklenirdi`);
  }
}

// ---- Kayıt (depo.js) testleri ----
// Gerçek localStorage yerine, aynı getItem/setItem arayüzünü taşıyan sahte bir depo kullanılır.
const { kayitlariOku, kayitEkle, kayitSil, butunKayitlariSil, DEPO_ANAHTARI } = require("./js/depo.js");

function sahteDepo(baslangicDegeri, yazmaHatasi = false) {
  const veri = {};
  if (baslangicDegeri !== undefined) veri[DEPO_ANAHTARI] = baslangicDegeri;
  return {
    getItem: (anahtar) => (anahtar in veri ? veri[anahtar] : null),
    setItem: (anahtar, deger) => {
      if (yazmaHatasi) throw new Error("depo dolu");
      veri[anahtar] = String(deger);
    }
  };
}

function kontrol(ad, kosul) {
  if (kosul) {
    console.log(`TAMAM  ${ad}`);
  } else {
    hataSayisi++;
    console.log(`HATA   ${ad}`);
  }
}

{
  const depo = sahteDepo();
  kontrol("depo: boş depo -> []", kayitlariOku(depo).length === 0);

  kontrol("depo: ekleme true döner", kayitEkle(200, 80, "duz", depo) === true);
  kayitEkle(181, 80, "duz", depo);
  let liste = kayitlariOku(depo);
  kontrol("depo: en yeni en başta", liste.length === 2 && liste[0].baslangic === 181 && liste[1].baslangic === 200);

  kayitEkle(200, 80, "duz", depo);
  liste = kayitlariOku(depo);
  kontrol("depo: aynı girdi tekrarlanmaz, en üste çıkar", liste.length === 2 && liste[0].baslangic === 200);

  kayitSil(liste[0].id, depo);
  liste = kayitlariOku(depo);
  kontrol("depo: id ile silme", liste.length === 1 && liste[0].baslangic === 181);

  kontrol("depo: olmayan id silinince bozulmaz", kayitSil("yok", depo) === true && kayitlariOku(depo).length === 1);

  kayitEkle(100, 40, "duz", depo);
  kontrol("depo: hepsini silme", butunKayitlariSil(depo) === true && kayitlariOku(depo).length === 0);
  kontrol("depo: boşken hepsini silme sorun çıkarmaz", butunKayitlariSil(depo) === true);
}
kontrol("depo: yazma hatasında hepsini silme false döner", butunKayitlariSil(sahteDepo(undefined, true)) === false);

kontrol("depo: bozuk JSON -> []", kayitlariOku(sahteDepo("{bozuk")).length === 0);
kontrol("depo: dizi olmayan veri -> []", kayitlariOku(sahteDepo('{"a":1}')).length === 0);
kontrol("depo: geçersiz kayıtlar süzülür",
  kayitlariOku(sahteDepo(JSON.stringify([
    { id: "a", baslangic: 200, bitis: 80, tur: "duz", tarih: 1 },
    { id: "b", baslangic: "x", bitis: 80, tur: "duz", tarih: 1 },
    null
  ]))).length === 1);
kontrol("depo: yazma hatasında kayitEkle false döner", kayitEkle(200, 80, "duz", sahteDepo(undefined, true)) === false);
kontrol("depo: depo yoksa (null) okuma [] , ekleme false",
  kayitlariOku(null).length === 0 && kayitEkle(200, 80, "duz", null) === false);

console.log(hataSayisi === 0 ? "\nTüm testler geçti." : `\n${hataSayisi} test başarısız.`);
process.exit(hataSayisi === 0 ? 0 : 1);
