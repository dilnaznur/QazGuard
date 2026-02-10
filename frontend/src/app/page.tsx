'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Shield, Zap, Eye, Radio } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen">
      {/* Hero Section */}
      <section className="relative px-6 py-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-100/50 via-transparent to-danger-100/50" />

        <div className="relative max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 mb-8 glass rounded-full"
            >
              <Shield className="w-5 h-5 text-primary-600" />
              <span className="text-sm font-medium text-slate-700">
                AI-Powered Fraud Detection
              </span>
            </motion.div>

            <h1 className="text-6xl md:text-7xl font-bold mb-6 leading-tight">
              Защитите себя от{' '}
              <span className="gradient-text">мошенников</span>
            </h1>

            <p className="text-xl text-slate-600 mb-12 max-w-3xl mx-auto">
              Анализируйте подозрительный контент в реальном времени. Тексты, ссылки,
              скриншоты, документы и аудио — мы поможем выявить мошенничество.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/analyze">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-4 bg-gradient-to-r from-primary-600 to-blue-600 text-white rounded-2xl font-semibold shadow-2xl hover:shadow-primary-500/50 transition-all"
                >
                  Начать анализ
                </motion.button>
              </Link>

              <Link href="/live">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-4 glass rounded-2xl font-semibold text-slate-700 hover:bg-white/90 transition-all flex items-center gap-2"
                >
                  <Radio className="w-5 h-5 text-danger-500" />
                  Live Mode
                </motion.button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="px-6 py-24">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="glass p-8 rounded-3xl hover:shadow-2xl transition-all group"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-blue-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <feature.icon className="w-6 h-6 text-white" />
                </div>

                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-slate-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="px-6 py-24 bg-gradient-to-br from-primary-50 to-blue-50">
        <div className="max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl font-bold mb-6">Как это работает?</h2>
            <p className="text-xl text-slate-600 mb-16">
              Три простых шага для защиты от мошенничества
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.2 }}
                className="relative"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-primary-600 to-blue-600 rounded-full flex items-center justify-center text-2xl font-bold text-white mb-6 mx-auto shadow-xl">
                  {index + 1}
                </div>
                <h3 className="text-xl font-bold mb-3">{step.title}</h3>
                <p className="text-slate-600">{step.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-24">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="glass p-12 rounded-3xl"
          >
            <h2 className="text-4xl font-bold mb-6">
              Готовы защитить себя?
            </h2>
            <p className="text-xl text-slate-600 mb-8">
              Попробуйте QazVerify прямо сейчас — бесплатно и без регистрации
            </p>
            <Link href="/analyze">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-10 py-5 bg-gradient-to-r from-primary-600 to-blue-600 text-white rounded-2xl font-bold text-lg shadow-2xl hover:shadow-primary-500/50 transition-all"
              >
                Начать прямо сейчас
              </motion.button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-12 border-t border-slate-200">
        <div className="max-w-7xl mx-auto text-center text-slate-600">
          <p>© 2026 QazVerify. Built for Infomatrix Competition.</p>
          <p className="text-sm mt-2">
            Сервис предоставляет вероятностную оценку риска и не является
            окончательным определением мошенничества.
          </p>
        </div>
      </footer>
    </main>
  );
}

const features = [
  {
    icon: Shield,
    title: 'Анализ текста',
    description: 'Проверка сообщений, писем и чатов на признаки мошенничества'
  },
  {
    icon: Eye,
    title: 'OCR скриншотов',
    description: 'Извлечение и анализ текста из изображений переписок'
  },
  {
    icon: Zap,
    title: 'Проверка ссылок',
    description: 'Детекция фишинговых ссылок и поддельных доменов'
  },
  {
    icon: Radio,
    title: 'Live Mode',
    description: 'Анализ звонков в реальном времени с мгновенными алертами'
  }
];

const steps = [
  {
    title: 'Загрузите контент',
    description: 'Текст, скриншот, ссылка, документ или включите микрофон'
  },
  {
    title: 'Получите анализ',
    description: 'AI проверит контент на признаки мошенничества'
  },
  {
    title: 'Примите решение',
    description: 'Следуйте рекомендациям и защитите свои данные'
  }
];
