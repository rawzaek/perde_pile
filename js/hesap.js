// hesap.js
// Perde pile hesabı. Ekranla ilgisi yok: sayı alır, sayı verir.
// Hem tarayıcıda (index.html) hem Node'da (test.js) çalışır.

// ---- Ayarlar -------------------------------------------------------------

// Pile türleri. Yeni tür eklemek için buraya bir satır eklemek yeter.
const PILE_TURLERI = {
  duz: {
    ad: "Düz pile",
    oran: 3,    // düz kumaş, pile kapanınca 3'te 1'ine iner
    enAz: 27,   // pilenin düz kumaştaki en küçük genişliği (cm)
    enCok: 33,  // pilenin düz kumaştaki en büyük genişliği (cm)
    orta: 30    // tercih edilen genişlik (cm)
  }
};

const HATA_PAYI = 1;       // bitmiş değer, istenenden en fazla bu kadar (cm) sapabilir
const BOSLUK_ESIGI = 8;    // pileler arası boşluk bunu geçerse kenarlar da paylaşıma katılır (cm)
const BOSLUK_ADIMI = 0.5;  // boşluklar 0,5'in katı olur (cm)
const PILE_ADIMI = 0.25;   // pile ölçüsü 0,25'in katı olur (cm)
const ONERI_ADIMI = 0.5;   // çözüm yoksa öneri ararken ölçü bu kadar kaydırılır (cm)
const ONERI_SINIRI = 60;   // öneri en fazla bu kadar uzakta aranır (cm)
const KUCUK = 1e-9;        // ondalık sayılardaki minik hesap farklarını yutar

// ---- Yardımcılar ---------------------------------------------------------

// İki ondalığa yuvarlar (ekrana yazılacak sayılar için).
function yuvarla(x) {
  return Math.round(x * 100) / 100;
}

// x'i, adımın katına AŞAĞI yuvarlar. KUCUK, 4,9999999 gibi hatalı sonuçları düzeltir.
function adimaYuvarla(x, adim) {
  return Math.floor(x / adim + KUCUK) * adim;
}

// Pilenin tercih grubunu söyler (1 en çok tercih edilen).
function grupBul(p, orta) {
  if (p === orta) return 1;               // tam 30
  if (Number.isInteger(p)) return 2;      // tam sayı
  if (Number.isInteger(p * 2)) return 3;  // .5'li
  if (Number.isInteger(p * 4)) return 4;  // .25 / .75'li
  return 5;                               // diğer kesirler
}

// n pile, p ölçüsünde yapılırsa bitmiş genişlik ne olur?
// Her pile, genişliği p - p/oran kadar azaltır (düz pilede 30 -> 10, yani 20 cm).
function bitmisHesapla(baslangic, n, p, oran) {
  return baslangic - (n * p * (oran - 1)) / oran;
}

// ---- 1) Pile sayısını ve pile ölçüsünü seç ----------------------------------

// Uygun (n, p) çiftlerini bulur, tercih sırasına göre en iyisini döndürür.
// Hiç uygun çift yoksa null döndürür.
function coz(baslangic, bitis, tur) {
  const adaylar = [];
  // Pileler kumaştan fazla yer kaplayamaz: n * enAz <= baslangic
  const nEnCok = Math.floor(baslangic / tur.enAz);
  const adimSayisi = Math.round((tur.enCok - tur.enAz) / PILE_ADIMI);

  for (let n = 2; n <= nEnCok; n++) {
    // a) Pile ölçüsünü 0,25'lik adımlarla dene.
    for (let i = 0; i <= adimSayisi; i++) {
      const p = tur.enAz + i * PILE_ADIMI;
      if (n * p > baslangic + KUCUK) continue;  // kumaşa sığmıyor
      const bitmis = bitmisHesapla(baslangic, n, p, tur.oran);
      const sapma = Math.abs(bitmis - bitis);
      if (sapma <= HATA_PAYI + KUCUK) {
        adaylar.push({ n, p, grup: grupBul(p, tur.orta), bitmis, sapma });
      }
    }

    // b) Son çare: bitişi tam tutturan kesirli pile ölçüsü (grup 5).
    const pTam = ((baslangic - bitis) * tur.oran) / ((tur.oran - 1) * n);
    const kesir = pTam / PILE_ADIMI;
    const izgaradaMi = Math.abs(kesir - Math.round(kesir)) < KUCUK;
    if (!izgaradaMi && pTam >= tur.enAz && pTam <= tur.enCok && n * pTam <= baslangic + KUCUK) {
      adaylar.push({ n, p: pTam, grup: 5, bitmis: bitis, sapma: 0 });
    }
  }

  if (adaylar.length === 0) return null;

  // Sıralama: önce tercih grubu, sonra 30'a yakınlık, eşitlikte küçük pile (çok pile).
  adaylar.sort((a, b) =>
    a.grup - b.grup ||
    Math.abs(a.p - tur.orta) - Math.abs(b.p - tur.orta) ||
    a.p - b.p ||
    a.sapma - b.sapma
  );
  return adaylar[0];
}

// ---- 2) Boşlukları yerleştir ------------------------------------------------

// Pilelere gitmeyen kumaşı (kalan) pileler arasına ve kenarlara dağıtır.
function yerlestir(baslangic, n, p) {
  const kalan = baslangic - n * p;

  // Önce sadece pileler arasına böl (n pile arasında n-1 boşluk var).
  let aralik = adimaYuvarla(kalan / (n - 1), BOSLUK_ADIMI);

  // Boşluk eşiği geçerse baştaki ve sondaki boşluğu da say (n + 1 boşluk).
  if (aralik > BOSLUK_ESIGI) {
    aralik = adimaYuvarla(kalan / (n + 1), BOSLUK_ADIMI);
  }

  // Artan kumaş iki kenara eşit bölünür.
  const kenar = (kalan - (n - 1) * aralik) / 2;

  return { kalan: yuvarla(kalan), aralik: yuvarla(aralik), kenar: yuvarla(kenar) };
}

// ---- 3) Çözüm yoksa öneri bul -----------------------------------------------

// Bir ölçüyü sabit tutup diğerini yukarı/aşağı kaydırarak çözüm çıkan en yakın değerleri arar.
function oneriBul(baslangic, bitis, tur) {
  const kumas = { asagi: null, yukari: null };  // bitiş sabit, başlangıç (kumaş) değişir
  const bitisO = { asagi: null, yukari: null }; // başlangıç sabit, bitiş değişir

  for (let fark = ONERI_ADIMI; fark <= ONERI_SINIRI; fark += ONERI_ADIMI) {
    const kucukBaslangic = baslangic - fark;
    if (kumas.asagi === null && kucukBaslangic > bitis && coz(kucukBaslangic, bitis, tur)) {
      kumas.asagi = kucukBaslangic;
    }
    if (kumas.yukari === null && coz(baslangic + fark, bitis, tur)) {
      kumas.yukari = baslangic + fark;
    }
    if (bitisO.asagi === null && bitis - fark > 0 && coz(baslangic, bitis - fark, tur)) {
      bitisO.asagi = bitis - fark;
    }
    if (bitisO.yukari === null && bitis + fark < baslangic && coz(baslangic, bitis + fark, tur)) {
      bitisO.yukari = bitis + fark;
    }
  }
  return { kumas, bitis: bitisO };
}

// ---- Dışarıya açılan tek fonksiyon ------------------------------------------

// baslangic: düz kumaş eni (cm), bitis: istenen bitmiş genişlik (cm)
function hesapla(baslangic, bitis, turAnahtari = "duz") {
  const tur = PILE_TURLERI[turAnahtari];
  if (!tur) {
    return { tamam: false, hata: "Bilinmeyen pile türü." };
  }
  if (!(baslangic > 0) || !(bitis > 0)) {  // NaN de buraya düşer
    return { tamam: false, hata: "Ölçüler sıfırdan büyük birer sayı olmalı." };
  }
  if (bitis >= baslangic) {
    return { tamam: false, hata: "Bitiş ölçüsü, başlangıç ölçüsünden küçük olmalı." };
  }

  const secilen = coz(baslangic, bitis, tur);
  if (!secilen) {
    return {
      tamam: false,
      hata: "Bu ölçülerle pile yapılamıyor.",
      oneriler: oneriBul(baslangic, bitis, tur)
    };
  }

  const { kalan, aralik, kenar } = yerlestir(baslangic, secilen.n, secilen.p);
  return {
    tamam: true,
    pileSayisi: secilen.n,
    pileOlcusu: yuvarla(secilen.p),
    pileYarisi: yuvarla(secilen.p / 2),
    bitmisPile: yuvarla(secilen.p / tur.oran),
    pileAraligi: aralik,
    kenarBosluk: kenar,
    kalanKumas: kalan,
    bitmisDeger: yuvarla(secilen.bitmis),
    istenenBitis: bitis,
    sapma: yuvarla(secilen.sapma)
  };
}

// Node'da (test.js) kullanılabilsin diye; tarayıcıda "module" yoktur, bu satır atlanır.
if (typeof module !== "undefined") {
  module.exports = { hesapla, PILE_TURLERI };
}
