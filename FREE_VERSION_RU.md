# 🆓 Полностью БЕСПЛАТНАЯ версия QazVerify

## Без AWS, без кредитов, без платежей!

Эта версия использует только **100% бесплатные сервисы** с щедрыми лимитами.

---

## 🎯 Архитектура бесплатной версии

```
┌─────────────────────┐
│   Vercel Frontend   │  FREE (Hobby Plan)
│   + API Routes      │  → 100 GB bandwidth/month
└──────────┬──────────┘  → Unlimited requests
           │
           ├─────────────────────────────┐
           │                             │
    ┌──────▼────────┐           ┌────────▼──────┐
    │ Groq API      │           │ Supabase      │
    │ (Free LLM)    │           │ (Free DB)     │
    │ - 14.4k req/m │           │ - 500 MB DB   │
    │ - Llama 3     │           │ - 1 GB files  │
    └───────────────┘           └───────────────┘
```

**Замены AWS сервисов:**

| AWS Service | Бесплатная альтернатива | Лимит |
|-------------|------------------------|-------|
| AWS Bedrock | **Groq API** (Llama 3.1) | 14,400 запросов/день |
| AWS Textract | **Tesseract.js** | Безлимит (клиент) |
| AWS Transcribe | **Web Speech API** | Безлимит (браузер) |
| DynamoDB | **Supabase** | 500 MB бесплатно |
| S3 | **Supabase Storage** | 1 GB бесплатно |
| Lambda | **Vercel Functions** | 100 GB-hours/месяц |
| ECS (WebSocket) | **Vercel Edge** | Безлимит |

---

## 🚀 Быстрый старт (15 минут)

### Шаг 1: Получить бесплатные API ключи

#### 1.1 Groq API (для AI анализа)

1. Зайдите на https://console.groq.com/
2. Зарегистрируйтесь (бесплатно)
3. Перейдите в API Keys
4. Создайте новый ключ
5. **Скопируйте:** `gsk_...`

**Лимиты:** 14,400 запросов/день = ~432,000/месяц
**Модель:** Llama 3.1 70B (бесплатно!)

#### 1.2 Supabase (для базы данных)

1. Зайдите на https://supabase.com/
2. Зарегистрируйтесь (бесплатно)
3. Создайте новый проект
4. Перейдите в Settings → API
5. **Скопируйте:**
   - `Project URL`: `https://xxx.supabase.co`
   - `anon public key`: `eyJhbGc...`

**Лимиты:**
- 500 MB база данных
- 1 GB файлового хранилища
- 2 GB пропускная способность

---

### Шаг 2: Настроить проект

```bash
cd QazVerify

# Переключиться на бесплатную ветку
git checkout -b free-version

# Установить зависимости
npm install
```

### Шаг 3: Создать бесплатный API endpoint

```bash
cd frontend

# Создать .env.local
cat > .env.local << 'EOF'
# Groq API для LLM
GROQ_API_KEY=gsk_ваш_ключ_здесь

# Supabase для БД и файлов
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_KEY=eyJhbGc...(service_role key)

# Не нужны AWS credentials!
EOF
```

### Шаг 4: Создать API Routes в Next.js

Создайте файл `frontend/src/app/api/analyze/text/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { calculateRiskScore } from '@qazverify/shared';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();

    // Rule-based detection (бесплатно)
    const ruleResult = calculateRiskScore(text);

    // LLM analysis через Groq (бесплатно)
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'Вы - эксперт по детекции мошенничества...'
        },
        {
          role: 'user',
          content: `Проанализируйте текст: ${text}`
        }
      ],
      model: 'llama-3.1-70b-versatile',
      temperature: 0.3,
      max_tokens: 1024
    });

    const llmResult = JSON.parse(completion.choices[0].message.content);

    // Объединить результаты
    const finalScore = Math.round(
      ruleResult.score * 0.4 + llmResult.scamRiskScore * 0.6
    );

    return NextResponse.json({
      jobId: crypto.randomUUID(),
      status: 'COMPLETED',
      report: {
        scamRiskScore: finalScore,
        redFlags: [...ruleResult.redFlags, ...llmResult.redFlags],
        recommendedActions: llmResult.recommendedActions,
        // ...
      }
    });

  } catch (error) {
    return NextResponse.json(
      { error: 'Analysis failed' },
      { status: 500 }
    );
  }
}
```

### Шаг 5: OCR без AWS Textract

Для анализа скриншотов используем **Tesseract.js** (работает в браузере):

```bash
npm install tesseract.js
```

```typescript
// frontend/src/lib/ocr.ts
import { createWorker } from 'tesseract.js';

export async function extractTextFromImage(imageFile: File): Promise<string> {
  const worker = await createWorker('rus+eng+kaz');
  const { data } = await worker.recognize(imageFile);
  await worker.terminate();
  return data.text;
}
```

**Преимущества:**
- ✅ Полностью бесплатно
- ✅ Работает офлайн
- ✅ Не нужны API ключи
- ✅ Поддерживает RU/EN/KZ

### Шаг 6: Live Mode без AWS Transcribe

Используем **Web Speech API** (встроен в браузер):

```typescript
// frontend/src/hooks/useSpeechRecognition.ts
export function useSpeechRecognition() {
  const [transcript, setTranscript] = useState('');

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error('Speech recognition not supported');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'ru-RU'; // или 'kk-KZ', 'en-US'

    recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      setTranscript(finalTranscript + interimTranscript);
    };

    recognition.start();
    return () => recognition.stop();
  }, []);

  return transcript;
}
```

**Преимущества:**
- ✅ Полностью бесплатно
- ✅ Работает офлайн
- ✅ Поддерживает русский, казахский, английский
- ✅ Real-time результаты

### Шаг 7: Деплой на Vercel (бесплатно)

```bash
# Установить Vercel CLI
npm install -g vercel

# Войти
vercel login

# Деплой
vercel --prod

# Добавить environment variables в Dashboard:
# - GROQ_API_KEY
# - NEXT_PUBLIC_SUPABASE_URL
# - NEXT_PUBLIC_SUPABASE_ANON_KEY
```

**Vercel Free Plan:**
- ✅ 100 GB bandwidth/месяц
- ✅ Безлимит requests
- ✅ Автоматический HTTPS
- ✅ CDN по всему миру

---

## 📊 Сравнение версий

| Параметр | AWS версия | FREE версия |
|----------|-----------|-------------|
| **Стоимость** | $8-10/1000 анализов | $0 |
| **Setup** | 30 минут + кредиты | 15 минут |
| **LLM** | Claude 3.5 Sonnet | Llama 3.1 70B |
| **Лимит/месяц** | 500k (с $5k) | 432k запросов |
| **OCR** | AWS Textract | Tesseract.js |
| **STT** | AWS Transcribe | Web Speech API |
| **Качество AI** | Отличное | Очень хорошее |
| **Latency** | ~2-3 сек | ~1-2 сек |
| **Офлайн режим** | Нет | OCR + STT да |

---

## 🎯 Лимиты бесплатной версии

### Groq API:
- **14,400 запросов/день** = ~432,000/месяц
- Это **432,000 анализов бесплатно!**

### Vercel:
- 100 GB bandwidth/месяц
- Безлимит функций
- Безлимит deployments

### Supabase:
- 500 MB база данных
- 1 GB файлы
- 2 GB трафик/месяц

**Для демо и конкурса этого более чем достаточно!**

---

## ⚡ Упрощенная установка

### Полная инструкция (15 минут):

```bash
# 1. Получить API ключи (5 мин)
# - Groq: https://console.groq.com/
# - Supabase: https://supabase.com/

# 2. Клонировать и настроить
cd QazVerify/frontend
npm install

# 3. Создать .env.local с ключами
cat > .env.local << 'EOF'
GROQ_API_KEY=gsk_...
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
EOF

# 4. Деплой
vercel --prod
```

**Готово! Полностью бесплатный сервис работает! 🎉**

---

## 🆚 Когда использовать какую версию?

### AWS версия (платная):
- ✅ Нужна максимальная точность (Claude 3.5)
- ✅ Есть $5k AWS credits
- ✅ Продакшн с большой нагрузкой
- ✅ Требуется offline OCR на сервере

### FREE версия:
- ✅ Нет бюджета / нет кредитов
- ✅ Демо для конкурса
- ✅ MVP / тестирование
- ✅ До 432k анализов/месяц
- ✅ Быстрый старт (15 минут)

---

## 🔥 Бонус: Groq очень быстрый!

**Groq** использует специальные LPU (Language Processing Units) и работает **в 10 раз быстрее** обычных LLM!

- Claude 3.5 на AWS: ~2-3 секунды
- Llama 3.1 на Groq: ~0.3-0.5 секунды ⚡

**Бесплатная версия даже быстрее платной!**

---

## 📝 Что нужно изменить в коде

Я могу помочь создать бесплатную версию. Нужно:

1. ✅ Заменить AWS Bedrock → Groq SDK
2. ✅ Заменить Lambda → Vercel API Routes
3. ✅ Заменить DynamoDB → Supabase
4. ✅ Добавить Tesseract.js для OCR
5. ✅ Использовать Web Speech API для STT
6. ✅ Убрать AWS CDK инфраструктуру

**Хотите, чтобы я создал эту версию?**

---

## ⚠️ Дисклеймер

**Groq лимиты:**
- 14,400 запросов/день
- Если превысите - нужно подождать до следующего дня
- Для продакшн с >14k запросов/день - нужна AWS версия

**Для Infomatrix конкурса FREE версия идеальна!** ✅

---

## 🎓 Итого

| Критерий | Результат |
|----------|-----------|
| Стоимость | **$0** |
| Время установки | **15 минут** |
| API ключи | 2 бесплатных |
| Качество | Отличное |
| Лимит | 432k/месяц |

**Готовы перейти на бесплатную версию?** 🚀
