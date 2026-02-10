import { RedFlagType, Severity, ScamCategory } from '../types';

// ============================================
// PATTERN DEFINITIONS
// ============================================

export interface FraudPattern {
  type: RedFlagType;
  category: ScamCategory[];
  weight: number;
  severity: Severity;
  patterns: {
    ru: RegExp[];
    kz?: RegExp[];
    en: RegExp[];
  };
  keywords: {
    ru: string[];
    kz?: string[];
    en: string[];
  };
  description: string;
  actionAdvice: string[];
}

export const FRAUD_PATTERNS: FraudPattern[] = [
  // ============================================
  // OTP_REQUEST
  // ============================================
  {
    type: RedFlagType.OTP_REQUEST,
    category: [ScamCategory.BANK_SCAM, ScamCategory.GOVERNMENT_IMPOSTER],
    weight: 25,
    severity: Severity.HIGH,
    patterns: {
      ru: [
        /смс[- ]?код/i,
        /sms[- ]?код/i,
        /код\s+из\s+смс/i,
        /код\s+подтвержден/i,
        /назовите\s+код/i,
        /продиктуйте\s+код/i,
        /пришел\s+код/i,
        /получили\s+код/i,
        /код\s+безопасности/i,
        /проверочный\s+код/i,
        /код\s+верификации/i,
        /\d{4,6}.*подтвержд/i
      ],
      kz: [
        /смс\s+код/i,
        /қауіпсіздік\s+коды/i,
        /растау\s+коды/i
      ],
      en: [
        /sms\s+code/i,
        /verification\s+code/i,
        /security\s+code/i,
        /tell\s+me\s+the\s+code/i,
        /what.*code/i,
        /received.*code/i,
        /2fa\s+code/i,
        /otp\s+code/i
      ]
    },
    keywords: {
      ru: ['смс-код', 'код из смс', 'назовите код', 'продиктуйте код', 'код безопасности', 'проверочный код'],
      kz: ['смс код', 'қауіпсіздік коды', 'растау коды'],
      en: ['sms code', 'verification code', 'security code', 'otp', '2fa code']
    },
    description: 'Requesting SMS codes or 2FA codes',
    actionAdvice: [
      'НИКОГДА не сообщайте коды из СМС',
      'Банк/сервис НИКОГДА не спрашивает коды',
      'Сразу прекратите диалог',
      'Позвоните в банк по номеру с карты'
    ]
  },

  // ============================================
  // URGENCY
  // ============================================
  {
    type: RedFlagType.URGENCY,
    category: [ScamCategory.BANK_SCAM, ScamCategory.COURIER_DELIVERY, ScamCategory.GOVERNMENT_IMPOSTER],
    weight: 15,
    severity: Severity.MEDIUM,
    patterns: {
      ru: [
        /срочно/i,
        /немедленно/i,
        /прямо\s+сейчас/i,
        /в\s+течение\s+\d+\s+(минут|часов)/i,
        /времен[ия]\s+нет/i,
        /успе[йь]те/i,
        /до\s+конца\s+(дня|часа)/i,
        /заблокир[ую]/i,
        /счет\s+заблокирован/i,
        /карта\s+заблокирована/i,
        /действуйте\s+быстро/i
      ],
      kz: [
        /шұғыл/i,
        /дереу/i,
        /уақыт\s+жоқ/i
      ],
      en: [
        /urgent/i,
        /immediately/i,
        /right\s+now/i,
        /hurry/i,
        /act\s+fast/i,
        /time\s+is\s+running\s+out/i,
        /within\s+\d+\s+(minutes|hours)/i,
        /account\s+(will\s+be\s+)?blocked/i,
        /card\s+(will\s+be\s+)?blocked/i
      ]
    },
    keywords: {
      ru: ['срочно', 'немедленно', 'прямо сейчас', 'заблокируют', 'времени нет'],
      kz: ['шұғыл', 'дереу', 'уақыт жоқ'],
      en: ['urgent', 'immediately', 'hurry', 'act fast', 'blocked']
    },
    description: 'Creating artificial time pressure',
    actionAdvice: [
      'Мошенники всегда создают искусственную спешку',
      'Легитимные организации дают время на раздумье',
      'Остановитесь и проверьте информацию самостоятельно'
    ]
  },

  // ============================================
  // MONEY_TRANSFER
  // ============================================
  {
    type: RedFlagType.MONEY_TRANSFER,
    category: [ScamCategory.BANK_SCAM, ScamCategory.RELATIVE_IN_TROUBLE, ScamCategory.INVESTMENTS],
    weight: 30,
    severity: Severity.HIGH,
    patterns: {
      ru: [
        /перевед[ия]те\s+деньги/i,
        /переведите\s+\d+/i,
        /пополните\s+счет/i,
        /отправьте\s+деньги/i,
        /внесите\s+средства/i,
        /безопасн[ый].*счет/i,
        /защищенн[ый].*счет/i,
        /резервн[ый].*счет/i,
        /временн[ый].*счет/i,
        /переброс.*средств/i,
        /перекин[ьт].*деньги/i
      ],
      kz: [
        /ақша\s+аудару/i,
        /қауіпсіз\s+шот/i,
        /ақша\s+жіберу/i
      ],
      en: [
        /transfer\s+money/i,
        /send\s+money/i,
        /wire\s+transfer/i,
        /safe\s+account/i,
        /secure\s+account/i,
        /temporary\s+account/i,
        /move\s+your\s+funds/i,
        /transfer.*\$\d+/i
      ]
    },
    keywords: {
      ru: ['переведите деньги', 'безопасный счет', 'защищенный счет', 'резервный счет', 'пополните счет'],
      kz: ['ақша аудару', 'қауіпсіз шот'],
      en: ['transfer money', 'safe account', 'secure account', 'wire transfer']
    },
    description: 'Requesting money transfers',
    actionAdvice: [
      'НИКОГДА не переводите деньги на "безопасные счета"',
      'Банк НИКОГДА не попросит переводить деньги',
      'Это классическая схема мошенничества',
      'Прекратите диалог и позвоните в банк'
    ]
  },

  // ============================================
  // BANK_IMPERSONATION
  // ============================================
  {
    type: RedFlagType.BANK_IMPERSONATION,
    category: [ScamCategory.BANK_SCAM],
    weight: 25,
    severity: Severity.HIGH,
    patterns: {
      ru: [
        /служба\s+безопасности\s+банка/i,
        /сотрудник\s+банка/i,
        /менеджер\s+банка/i,
        /отдел\s+безопасности/i,
        /специалист\s+банка/i,
        /центробанк/i,
        /цб\s+рк/i,
        /я\s+из\s+(каспи|халык|forte|home\s*credit)/i,
        /антифрод/i,
        /противодействи[ея].*мошенничеств/i
      ],
      kz: [
        /банктің\s+қауіпсіздік\s+қызметі/i,
        /банк\s+қызметкері/i,
        /орталық\s+банк/i
      ],
      en: [
        /bank\s+security/i,
        /bank\s+employee/i,
        /bank\s+representative/i,
        /fraud\s+department/i,
        /security\s+department/i,
        /antifraud/i,
        /i('m|\s+am)\s+from\s+the\s+bank/i
      ]
    },
    keywords: {
      ru: ['служба безопасности банка', 'сотрудник банка', 'отдел безопасности', 'антифрод', 'центробанк'],
      kz: ['банктің қауіпсіздік қызметі', 'орталық банк'],
      en: ['bank security', 'fraud department', 'antifraud', 'bank employee']
    },
    description: 'Pretending to be bank employee',
    actionAdvice: [
      'Завершите звонок',
      'Позвоните в банк самостоятельно по номеру с карты',
      'Настоящие сотрудники банка НЕ звонят с требованиями',
      'Проверьте номер телефона на официальном сайте банка'
    ]
  },

  // ============================================
  // GOVERNMENT_IMPERSONATION
  // ============================================
  {
    type: RedFlagType.GOVERNMENT_IMPERSONATION,
    category: [ScamCategory.GOVERNMENT_IMPOSTER],
    weight: 25,
    severity: Severity.HIGH,
    patterns: {
      ru: [
        /полиц[ия]/i,
        /комитет\s+национальной\s+безопасности/i,
        /кнб/i,
        /налоговая/i,
        /фискальная\s+служба/i,
        /министерство/i,
        /прокуратура/i,
        /следствие/i,
        /следствен[ый]/i,
        /уголовн[ое].*дело/i,
        /возбуждено\s+дело/i,
        /вас\s+подозревают/i,
        /в\s+отношении\s+вас/i
      ],
      kz: [
        /полиция/i,
        /ҰҚК/i,
        /салық\s+қызметі/i,
        /министрлік/i
      ],
      en: [
        /police/i,
        /law\s+enforcement/i,
        /tax\s+office/i,
        /irs/i,
        /ministry/i,
        /investigation/i,
        /criminal\s+case/i,
        /you\s+are\s+suspected/i
      ]
    },
    keywords: {
      ru: ['полиция', 'КНБ', 'налоговая', 'уголовное дело', 'следствие', 'прокуратура'],
      kz: ['полиция', 'ҰҚК', 'салық қызметі'],
      en: ['police', 'tax office', 'investigation', 'criminal case']
    },
    description: 'Pretending to be government official',
    actionAdvice: [
      'Государственные органы НЕ требуют деньги по телефону',
      'Официальные запросы идут только письменно',
      'Повесьте трубку и проверьте информацию',
      'Обратитесь в отделение полиции самостоятельно'
    ]
  },

  // ============================================
  // SECRECY
  // ============================================
  {
    type: RedFlagType.SECRECY,
    category: [ScamCategory.BANK_SCAM, ScamCategory.RELATIVE_IN_TROUBLE, ScamCategory.INVESTMENTS],
    weight: 20,
    severity: Severity.MEDIUM,
    patterns: {
      ru: [
        /никому\s+не\s+говорите/i,
        /не\s+сообщайте\s+никому/i,
        /держите\s+в\s+тайне/i,
        /конфиденциально/i,
        /это\s+секрет/i,
        /не\s+рассказывайте/i,
        /между\s+нами/i,
        /только\s+для\s+вас/i,
        /не\s+распространяйте/i
      ],
      kz: [
        /ешкімге\s+айтпаңыз/i,
        /құпия/i,
        /жасырын/i
      ],
      en: [
        /don't\s+tell\s+anyone/i,
        /keep\s+it\s+secret/i,
        /confidential/i,
        /between\s+us/i,
        /don't\s+share/i,
        /only\s+for\s+you/i
      ]
    },
    keywords: {
      ru: ['никому не говорите', 'держите в тайне', 'конфиденциально', 'не рассказывайте'],
      kz: ['ешкімге айтпаңыз', 'құпия'],
      en: ["don't tell anyone", 'keep it secret', 'confidential']
    },
    description: 'Requesting secrecy',
    actionAdvice: [
      'Законные операции НЕ требуют секретности',
      'Мошенники всегда просят не рассказывать другим',
      'Обсудите ситуацию с близкими или друзьями'
    ]
  },

  // ============================================
  // REMOTE_ACCESS
  // ============================================
  {
    type: RedFlagType.REMOTE_ACCESS,
    category: [ScamCategory.BANK_SCAM],
    weight: 30,
    severity: Severity.HIGH,
    patterns: {
      ru: [
        /teamviewer/i,
        /anydesk/i,
        /удаленный\s+доступ/i,
        /подключ[ия].*к\s+вашему\s+компьютеру/i,
        /установите\s+программу/i,
        /скачайте\s+приложение/i,
        /дайте\s+доступ/i,
        /разреш[ия].*доступ/i
      ],
      kz: [
        /қашықтан\s+қол\s+жеткізу/i,
        /бағдарлама\s+орнату/i
      ],
      en: [
        /teamviewer/i,
        /anydesk/i,
        /remote\s+access/i,
        /install\s+this\s+app/i,
        /download\s+this\s+program/i,
        /give\s+me\s+access/i,
        /allow\s+access/i
      ]
    },
    keywords: {
      ru: ['teamviewer', 'anydesk', 'удаленный доступ', 'установите программу'],
      kz: ['қашықтан қол жеткізу', 'бағдарлама орнату'],
      en: ['teamviewer', 'anydesk', 'remote access', 'install app']
    },
    description: 'Requesting remote access to device',
    actionAdvice: [
      'НИКОГДА не устанавливайте программы удаленного доступа',
      'Банк НИКОГДА не попросит такой доступ',
      'Это дает мошенникам полный контроль над устройством',
      'Немедленно прекратите диалог'
    ]
  },

  // ============================================
  // INVESTMENT_PROMISE
  // ============================================
  {
    type: RedFlagType.INVESTMENT_PROMISE,
    category: [ScamCategory.INVESTMENTS],
    weight: 20,
    severity: Severity.MEDIUM,
    patterns: {
      ru: [
        /гарантирован[ый].*доход/i,
        /\d+%\s+в\s+(день|неделю|месяц)/i,
        /пассивный\s+доход/i,
        /инвестиц[ия]/i,
        /биткоин/i,
        /крипт[ао]/i,
        /форекс/i,
        /бинарн[ые].*опцион/i,
        /удво[ия].*капитал/i,
        /быстрые\s+деньги/i,
        /заработ[ок].*без\s+усилий/i
      ],
      kz: [
        /кепілденген\s+табыс/i,
        /инвестиция/i,
        /пассивті\s+табыс/i
      ],
      en: [
        /guaranteed\s+return/i,
        /\d+%\s+per\s+(day|week|month)/i,
        /passive\s+income/i,
        /investment\s+opportunity/i,
        /bitcoin/i,
        /crypto/i,
        /forex/i,
        /binary\s+options/i,
        /double\s+your\s+money/i,
        /get\s+rich\s+quick/i
      ]
    },
    keywords: {
      ru: ['гарантированный доход', 'пассивный доход', 'инвестиции', 'биткоин', 'быстрые деньги'],
      kz: ['кепілденген табыс', 'инвестиция'],
      en: ['guaranteed return', 'passive income', 'crypto', 'forex', 'get rich quick']
    },
    description: 'Unrealistic investment promises',
    actionAdvice: [
      'Гарантированной прибыли не существует',
      'Высокая доходность = высокий риск',
      'Проверьте лицензию у National Bank of Kazakhstan',
      'Не инвестируйте в непроверенные проекты'
    ]
  },

  // ============================================
  // LINK_SPOOFING
  // ============================================
  {
    type: RedFlagType.LINK_SPOOFING,
    category: [ScamCategory.BANK_SCAM, ScamCategory.MARKETPLACE_SCAM],
    weight: 20,
    severity: Severity.HIGH,
    patterns: {
      ru: [
        /перейдите\s+по\s+ссылке/i,
        /откройте\s+ссылку/i,
        /нажмите\s+на\s+ссылку/i,
        /пройдите\s+по\s+ссылке/i
      ],
      kz: [
        /сілтемені\s+ашыңыз/i,
        /сілтемеге\s+өтіңіз/i
      ],
      en: [
        /click\s+this\s+link/i,
        /open\s+this\s+link/i,
        /follow\s+this\s+link/i,
        /visit\s+this\s+link/i
      ]
    },
    keywords: {
      ru: ['перейдите по ссылке', 'откройте ссылку', 'нажмите на ссылку'],
      kz: ['сілтемені ашыңыз'],
      en: ['click this link', 'open this link', 'follow link']
    },
    description: 'Suspicious link behavior',
    actionAdvice: [
      'НЕ переходите по подозрительным ссылкам',
      'Проверьте домен сайта',
      'Банки не отправляют ссылки в SMS',
      'Зайдите на сайт самостоятельно через браузер'
    ]
  },

  // ============================================
  // COURIER_DELIVERY
  // ============================================
  {
    type: RedFlagType.COURIER_DELIVERY,
    category: [ScamCategory.COURIER_DELIVERY],
    weight: 15,
    severity: Severity.MEDIUM,
    patterns: {
      ru: [
        /курьер/i,
        /доставка/i,
        /посылка/i,
        /отправление/i,
        /не\s+получен[ао]\s+посылк/i,
        /задержан[ао]\s+на\s+таможне/i,
        /доплат[аи].*за\s+доставку/i,
        /оплатите\s+пошлину/i
      ],
      kz: [
        /курьер/i,
        /жеткізу/i,
        /сәлемдеме/i,
        /кедендік\s+баж/i
      ],
      en: [
        /courier/i,
        /delivery/i,
        /package/i,
        /parcel/i,
        /shipment/i,
        /held\s+at\s+customs/i,
        /pay\s+for\s+delivery/i,
        /customs\s+fee/i
      ]
    },
    keywords: {
      ru: ['курьер', 'доставка', 'посылка', 'таможня', 'доплата'],
      kz: ['курьер', 'жеткізу', 'кедендік баж'],
      en: ['courier', 'delivery', 'package', 'customs fee']
    },
    description: 'Fake delivery notifications',
    actionAdvice: [
      'Проверьте трек-номер на официальном сайте службы доставки',
      'Не переходите по ссылкам из SMS',
      'Свяжитесь с отправителем напрямую',
      'Проверьте, заказывали ли вы что-то'
    ]
  },

  // ============================================
  // RELATIVE_IN_TROUBLE
  // ============================================
  {
    type: RedFlagType.RELATIVE_IN_TROUBLE,
    category: [ScamCategory.RELATIVE_IN_TROUBLE],
    weight: 25,
    severity: Severity.HIGH,
    patterns: {
      ru: [
        /попал\s+в\s+беду/i,
        /попал\s+в\s+аварию/i,
        /сбил\s+человека/i,
        /в\s+больнице/i,
        /нужны\s+деньги\s+на\s+операцию/i,
        /задержан\s+полицией/i,
        /в\s+отделении\s+полиции/i,
        /нужен\s+адвокат/i,
        /мама\s+\/\s+папа/i,
        /твой\s+сын\s+\/\s+дочь/i
      ],
      kz: [
        /қиын\s+жағдайда/i,
        /апатқа\s+ұшырады/i,
        /полиция\s+ұстады/i
      ],
      en: [
        /in\s+trouble/i,
        /car\s+accident/i,
        /hit\s+someone/i,
        /in\s+hospital/i,
        /need\s+money\s+for\s+surgery/i,
        /arrested/i,
        /need\s+a\s+lawyer/i,
        /your\s+son\s+\/\s+daughter/i
      ]
    },
    keywords: {
      ru: ['попал в беду', 'аварія', 'больница', 'задержан', 'нужен адвокат', 'деньги на операцию'],
      kz: ['қиын жағдайда', 'апат', 'полиция ұстады'],
      en: ['in trouble', 'car accident', 'arrested', 'need lawyer', 'hospital']
    },
    description: 'Impersonating relative in danger',
    actionAdvice: [
      'Позвоните родственнику напрямую',
      'Задайте вопрос, ответ на который знаете только вы',
      'Не переводите деньги сразу',
      'Проверьте информацию у других членов семьи'
    ]
  },

  // ============================================
  // JOB_OFFER
  // ============================================
  {
    type: RedFlagType.JOB_OFFER,
    category: [ScamCategory.JOB_SCAM],
    weight: 15,
    severity: Severity.MEDIUM,
    patterns: {
      ru: [
        /работа\s+на\s+дому/i,
        /удаленная\s+работа/i,
        /высокий\s+доход/i,
        /без\s+опыта/i,
        /легкий\s+заработок/i,
        /свободный\s+график/i,
        /работа\s+в\s+интернете/i,
        /курьер.*\d+.*тенге/i
      ],
      kz: [
        /үйде\s+жұмыс/i,
        /қашықтан\s+жұмыс/i,
        /жоғары\s+табыс/i
      ],
      en: [
        /work\s+from\s+home/i,
        /remote\s+job/i,
        /high\s+income/i,
        /no\s+experience\s+required/i,
        /easy\s+money/i,
        /flexible\s+schedule/i
      ]
    },
    keywords: {
      ru: ['работа на дому', 'высокий доход', 'без опыта', 'легкий заработок'],
      kz: ['үйде жұмыс', 'жоғары табыс'],
      en: ['work from home', 'high income', 'no experience', 'easy money']
    },
    description: 'Too good to be true job offers',
    actionAdvice: [
      'Проверьте компанию в интернете',
      'Остерегайтесь предоплаты/депозита',
      'Реальные работодатели не требуют деньги',
      'Проверьте отзывы о компании'
    ]
  },

  // ============================================
  // MARKETPLACE_SCAM
  // ============================================
  {
    type: RedFlagType.MARKETPLACE_SCAM,
    category: [ScamCategory.MARKETPLACE_SCAM],
    weight: 15,
    severity: Severity.MEDIUM,
    patterns: {
      ru: [
        /предоплата/i,
        /сначала\s+оплатите/i,
        /переведите\s+аванс/i,
        /оплата\s+через\s+/i,
        /отправлю\s+после\s+оплаты/i,
        /kaspi\s+gold/i
      ],
      kz: [
        /алдын\s+ала\s+төлем/i,
        /төлем\s+жасаңыз/i
      ],
      en: [
        /prepayment/i,
        /pay\s+first/i,
        /advance\s+payment/i,
        /send\s+money\s+first/i
      ]
    },
    keywords: {
      ru: ['предоплата', 'оплатите сначала', 'переведите аванс'],
      kz: ['алдын ала төлем'],
      en: ['prepayment', 'pay first', 'advance payment']
    },
    description: 'Suspicious marketplace behavior',
    actionAdvice: [
      'Используйте защищенные сделки на платформе',
      'Не переводите деньги напрямую',
      'Встречайтесь в безопасных местах',
      'Проверьте рейтинг продавца'
    ]
  },

  // ============================================
  // PERSONAL_INFO_REQUEST
  // ============================================
  {
    type: RedFlagType.PERSONAL_INFO_REQUEST,
    category: [ScamCategory.BANK_SCAM, ScamCategory.OTHER],
    weight: 20,
    severity: Severity.HIGH,
    patterns: {
      ru: [
        /номер\s+карты/i,
        /cvv/i,
        /cvc/i,
        /срок\s+действия\s+карты/i,
        /данные\s+карты/i,
        /реквизиты\s+карты/i,
        /пин[- ]?код/i,
        /данные\s+паспорта/i,
        /иин/i,
        /номер\s+паспорта/i
      ],
      kz: [
        /карта\s+нөмірі/i,
        /жеке\s+деректер/i,
        /ЖСН/i
      ],
      en: [
        /card\s+number/i,
        /cvv/i,
        /cvc/i,
        /expiry\s+date/i,
        /card\s+details/i,
        /pin\s+code/i,
        /social\s+security/i,
        /passport\s+number/i
      ]
    },
    keywords: {
      ru: ['номер карты', 'cvv', 'срок действия', 'пин-код', 'данные паспорта', 'ИИН'],
      kz: ['карта нөмірі', 'жеке деректер', 'ЖСН'],
      en: ['card number', 'cvv', 'expiry date', 'pin code', 'passport']
    },
    description: 'Requesting sensitive personal information',
    actionAdvice: [
      'НИКОГДА не сообщайте данные карты',
      'Банк уже знает все ваши данные',
      'Это классический признак мошенничества',
      'Прекратите диалог немедленно'
    ]
  }
];

// ============================================
// CATEGORY DESCRIPTIONS & RECOMMENDATIONS
// ============================================

export const SCAM_CATEGORY_INFO: Record<ScamCategory, { description: string; commonTactics: string[] }> = {
  [ScamCategory.BANK_SCAM]: {
    description: 'Мошенничество от имени банка или финансовой организации',
    commonTactics: [
      'Звонок от "сотрудника банка"',
      'Запрос кодов из СМС',
      'Просьба перевести деньги на "безопасный счет"',
      'Установка программ удаленного доступа'
    ]
  },
  [ScamCategory.COURIER_DELIVERY]: {
    description: 'Мошенничество с якобы доставкой посылок',
    commonTactics: [
      'SMS о несуществующей посылке',
      'Требование оплатить "таможенную пошлину"',
      'Подозрительные ссылки для "отслеживания"'
    ]
  },
  [ScamCategory.INVESTMENTS]: {
    description: 'Инвестиционное мошенничество и финансовые пирамиды',
    commonTactics: [
      'Обещание гарантированного дохода',
      'Нереалистичная доходность',
      'Давление "вложить сейчас"',
      'Непроверенные проекты'
    ]
  },
  [ScamCategory.GOVERNMENT_IMPOSTER]: {
    description: 'Мошенничество от имени госорганов',
    commonTactics: [
      'Звонок от "полиции"',
      'Угрозы уголовным делом',
      'Требование оплаты штрафов',
      'Запрос личных данных'
    ]
  },
  [ScamCategory.RELATIVE_IN_TROUBLE]: {
    description: 'Мошенничество с использованием родственников',
    commonTactics: [
      'Звонок от "родственника в беде"',
      'Срочная просьба о деньгах',
      'История с аварией/больницей',
      'Просьба не звонить родственнику'
    ]
  },
  [ScamCategory.ROMANCE_SCAM]: {
    description: 'Романтическое мошенничество',
    commonTactics: [
      'Быстрое развитие отношений',
      'Просьбы о деньгах',
      'Истории о проблемах',
      'Отказ от видеозвонков'
    ]
  },
  [ScamCategory.JOB_SCAM]: {
    description: 'Мошенничество с предложениями работы',
    commonTactics: [
      'Нереалистично высокая зарплата',
      'Требование предоплаты',
      'Работа без опыта и навыков',
      'Подозрительные условия'
    ]
  },
  [ScamCategory.MARKETPLACE_SCAM]: {
    description: 'Мошенничество на торговых площадках',
    commonTactics: [
      'Требование предоплаты',
      'Отказ от безопасной сделки',
      'Подозрительно низкие цены',
      'Давление "купить сейчас"'
    ]
  },
  [ScamCategory.OTHER]: {
    description: 'Другие виды мошенничества',
    commonTactics: [
      'Различные схемы обмана',
      'Нестандартные подходы',
      'Комбинированные тактики'
    ]
  }
};

// ============================================
// COMMON BRAND NAMES (for typosquatting detection)
// ============================================

export const KNOWN_BRANDS = {
  banks: ['kaspi', 'halykbank', 'bereke', 'homebank', 'forte', 'sberbank', 'vtb', 'alfabank'],
  marketplaces: ['olx', 'kolesa', 'krisha', 'market', 'wildberries', 'ozon'],
  services: ['govservices', 'egov', 'kolesa', 'facebook', 'instagram', 'whatsapp'],
  delivery: ['cdek', 'kazpost', 'dhl', 'fedex']
};

// ============================================
// SUSPICIOUS TLDs
// ============================================

export const SUSPICIOUS_TLDS = [
  'tk', 'ml', 'ga', 'cf', 'gq', // Free TLDs
  'xyz', 'top', 'work', 'click', 'link',
  'info', 'pw', 'cc'
];
