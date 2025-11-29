#!/usr/bin/env node

console.log('🤔 ProblemDetector Parametreleri - Mantıklı Yaklaşım Analizi\n');
console.log('='.repeat(70));

const options = [
  {
    name: 'SEÇENEK 1: Mevcut Durum (Değişiklik Yok)',
    params: {
      thought: 'string (zorunlu)',
      keywords: 'string[] (zorunlu)',
      topics: 'string[] (zorunlu)',
      userProvidedProblems: 'string[]? (opsiyonel)'
    },
    pros: [
      '✅ Basit ve anlaşılır',
      '✅ Performanslı (keywords/topics zaten hesaplanmış)',
      '✅ Geriye uyumlu'
    ],
    cons: [
      '❌ Düşünce geçmişini ele almıyor',
      '❌ Tekrar tespit önlenemiyor',
      '❌ Diğer analyzer\'larla tutarsız',
      '❌ Context-aware değil'
    ],
    score: 3
  },
  {
    name: 'SEÇENEK 2: thoughtHistory Ekle (Opsiyonel)',
    params: {
      thought: 'string (zorunlu)',
      keywords: 'string[] (zorunlu)',
      topics: 'string[] (zorunlu)',
      userProvidedProblems: 'string[]? (opsiyonel)',
      thoughtHistory: 'ThoughtData[]? (opsiyonel) - YENİ'
    },
    pros: [
      '✅ Düşünce geçmişini ele alabilir',
      '✅ Tekrar tespit önlenebilir',
      '✅ Diğer analyzer\'larla tutarlı',
      '✅ Context-aware detection',
      '✅ Geriye uyumlu (opsiyonel)',
      '✅ Performanslı (keywords/topics zaten hesaplanmış)'
    ],
    cons: [
      '⚠️ Biraz daha kompleks API'
    ],
    score: 9
  },
  {
    name: 'SEÇENEK 3: keywords/topics Opsiyonel Yap',
    params: {
      thought: 'string (zorunlu)',
      keywords: 'string[]? (opsiyonel)',
      topics: 'string[]? (opsiyonel)',
      userProvidedProblems: 'string[]? (opsiyonel)',
      thoughtHistory: 'ThoughtData[]? (opsiyonel)'
    },
    pros: [
      '✅ Daha esnek API',
      '✅ Kullanıcı keywords/topics hesaplamak zorunda değil'
    ],
    cons: [
      '❌ Performans kaybı (her seferinde hesaplanır)',
      '❌ generateAnalysis içinde zaten hesaplanıyor (gereksiz tekrar)',
      '❌ QuestionGenerator da keywords/topics kullanıyor (tutarsızlık)',
      '❌ Kod tekrarı riski'
    ],
    score: 4
  },
  {
    name: 'SEÇENEK 4: Sadece thought ve thoughtHistory',
    params: {
      thought: 'string (zorunlu)',
      thoughtHistory: 'ThoughtData[]? (opsiyonel)',
      userProvidedProblems: 'string[]? (opsiyonel)'
    },
    pros: [
      '✅ Çok basit API',
      '✅ Düşünce geçmişini ele alabilir'
    ],
    cons: [
      '❌ Her seferinde keywords/topics hesaplanır (performans kaybı)',
      '❌ generateAnalysis içinde zaten hesaplanıyor (gereksiz tekrar)',
      '❌ QuestionGenerator ile tutarsızlık',
      '❌ Breaking change (mevcut kod çalışmaz)'
    ],
    score: 2
  }
];

options.forEach((option, index) => {
  console.log(`\n${option.name}`);
  console.log('-'.repeat(70));
  console.log('📋 Parametreler:');
  Object.entries(option.params).forEach(([key, value]) => {
    console.log(`   ${key}: ${value}`);
  });
  console.log('\n✅ Artıları:');
  option.pros.forEach(pro => console.log(`   ${pro}`));
  console.log('\n❌ Eksileri:');
  option.cons.forEach(con => console.log(`   ${con}`));
  console.log(`\n📊 Skor: ${option.score}/10`);
});

console.log('\n' + '='.repeat(70));
console.log('🏆 EN MANTIKLI YAKLAŞIM: SEÇENEK 2');
console.log('='.repeat(70));
console.log(`
NEDEN?

1. ✅ Performans: keywords/topics zaten generateAnalysis içinde hesaplanıyor
   (satır 3518-3519). Tekrar hesaplanması gereksiz.

2. ✅ Tutarlılık: QuestionGenerator da keywords/topics kullanıyor.
   Aynı pattern'i korumak mantıklı.

3. ✅ Geriye Uyumluluk: thoughtHistory opsiyonel olduğu için
   mevcut kod çalışmaya devam eder.

4. ✅ Diğer Analyzer'larla Uyum: ConnectionAnalyzer, ThoughtEvaluator
   gibi analyzer'lar da history alıyor. Aynı pattern.

5. ✅ Fonksiyonellik: Düşünce geçmişini ele alarak tekrar tespit
   önlenebilir, context-aware detection yapılabilir.

6. ✅ Esneklik: İsteyen thoughtHistory geçirir, istemeyen geçirmez.
   Her iki durumda da çalışır.
`);

console.log('📝 Önerilen Metod İmzası:');
console.log(`
async detectPotentialProblems(
  thought: string,                    // ZORUNLU
  keywords: string[],                  // ZORUNLU (performans için)
  topics: string[],                    // ZORUNLU (performans için)
  userProvidedProblems?: string[],     // OPSİYONEL
  thoughtHistory?: ThoughtData[]       // OPSİYONEL (YENİ - önerilen)
): Promise<string[]>
`);

