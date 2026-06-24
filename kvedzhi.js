// Функция автоматического анализа выделенного текста
async function runAutoAnalysis() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id || tab.url.startsWith('chrome://')) return;

    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.getSelection().toString()
    }, (results) => {
      const statusBox = document.getElementById('statusBox');
      if (!statusBox) return;

      if (!results || !results[0] || !results[0].result || results[0].result.trim() === "") {
        statusBox.innerText = "ℹ️ Выделите текст для анализа";
        statusBox.style.color = "#a6adbb";
        return;
      }

      const text = results[0].result.toLowerCase();
      const toxicWords = ["услышал", "напоминаю", "как и говорил", "срочно", "надеюсь на понимание", "внимательнее", "будьте добры", "прошу заметить", "господа", "уважаемые"];
      const hasToxic = toxicWords.some(word => text.includes(word));

      if (hasToxic) {
        statusBox.innerText = "⚠️ Обнаружена скрытая агрессия!";
        statusBox.style.color = "#ff4e50";
      } else {
        statusBox.innerText = "✅ Эмоциональный фон: Нейтральный";
        statusBox.style.color = "#00ffcc";
      }
    });
  } catch (e) {
    console.log("Авто-анализ недоступен");
  }
}

// Запуск анализа при старте и ПРИ НАВЕДЕНИИ МЫШКИ на расширение (Живой трекинг!)
document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem('kvedmail_saved_theme');
  if (savedTheme && themes[savedTheme]) {
    changeTheme(savedTheme);
  }
  runAutoAnalysis();
});
document.body.addEventListener('mouseenter', runAutoAnalysis);

// Кнопка 1. Адаптация текста (На "Ты" / На "Вы")
document.getElementById('applyBtn').addEventListener('click', async () => {
  const tone = document.getElementById('toneSelect').value;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;
    
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [tone],
      func: (selectedTone) => {
        const selection = window.getSelection();
        let text = selection.toString();
        
        if (!text || text.trim() === "") {
          alert('Пожалуйста, выделите мышкой текст письма на странице!');
          return;
        }

        function safeReplace(sourceText, targetWord, replacementWord) {
          const regex = new RegExp('(?<![а-яёА-ЯЁ])' + targetWord + '(?![а-яёА-ЯЁ])', 'gi');
          return sourceText.replace(regex, (match, offset, fullString) => {
            const textBefore = fullString.slice(0, offset).trim();
            const isStartOfSentence = offset === 0 || textBefore.endsWith('.') || textBefore.endsWith('!') || textBefore.endsWith('?');
            if (isStartOfSentence) return replacementWord.charAt(0).toUpperCase() + replacementWord.slice(1);
            if (match === match.toUpperCase()) return replacementWord.toUpperCase();
            return replacementWord;
          });
        }

        if (selectedTone === "friendly") {
          text = text.replace(/лись(?![а-яёА-ЯЁ])/gi, "ся");
          text = text.replace(/ись(?![а-яёА-ЯЁ])/gi, "ся");
          text = text.replace(/етесь(?![а-яёА-ЯЁ])/gi, "ешься");
          text = text.replace(/итесь(?![а-яёА-ЯЁ])/gi, "ишься");
          text = text.replace(/ете(?![а-яёА-ЯЁ])/gi, "ешь");
          text = text.replace(/ите(?![а-яёА-ЯЁ])/gi, "ишь");
          text = text.replace(/ли(?![а-яёА-ЯЁ])/gi, "л");

          text = safeReplace(text, "здравствуйте", "привет");
          text = safeReplace(text, "добрый день", "привет");
          text = safeReplace(text, "с уважением", "на связи");
          text = safeReplace(text, "до свидания", "пока");
          text = safeReplace(text, "вы", "ты");
          text = safeReplace(text, "вас", "тебя");
          text = safeReplace(text, "вам", "тебе");
          text = safeReplace(text, "вами", "тобой");
          text = safeReplace(text, "ваш", "твой");
          text = safeReplace(text, "ваша", "твоя");
          text = safeReplace(text, "ваше", "твоё");
          text = safeReplace(text, "ваши", "твои");
        } else {
          text = text.replace(/лся(?![а-яёА-ЯЁ])/gi, "лись");
          text = text.replace(/ешься(?![а-яёА-ЯЁ])/gi, "етесь");
          text = text.replace(/ишься(?![а-яёА-ЯЁ])/gi, "итесь");
          text = text.replace(/ешь(?![а-яёА-ЯЁ])/gi, "ете");
          text = text.replace(/ишь(?![а-яёА-ЯЁ])/gi, "ите");
          text = text.replace(/(?<!\b(и|или|в|на|с|к|у|о|за|по|при|обо))\b([а-яёА-ЯЁ]+)и(?![а-яёА-ЯЁ])/gi, "$2ите");
          text = text.replace(/\b([а-яёА-ЯЁ]+)ь(?![а-яёА-ЯЁ])/gi, "$1ьте");

          text = safeReplace(text, "привет", "Здравствуйте");
          text = safeReplace(text, "пока", "До свидания");
          text = safeReplace(text, "на связи", "С уважением");
          text = safeReplace(text, "ты", "вы");
          text = safeReplace(text, "тебя", "вас");
          text = safeReplace(text, "тебе", "вам");
          text = safeReplace(text, "тобой", "вами");
          text = safeReplace(text, "твой", "ваш");
          text = safeReplace(text, "твоя", "ваша");
          text = safeReplace(text, "твоё", "ваше");
          text = safeReplace(text, "твои", "ваши");
          text = safeReplace(text, "можешь", "можете");
          text = safeReplace(text, "знаешь", "знаете");
          text = safeReplace(text, "хочешь", "хотите");
          text = safeReplace(text, "успеешь", "успеете");
          text = safeReplace(text, "спешишь", "спешите");
          text = safeReplace(text, "подскажи", "подскажите");
          text = safeReplace(text, "скинь", "скиньте");
          text = safeReplace(text, "проверь", "проверьте");
          text = safeReplace(text, "отправь", "отправьте");
        }

        const range = selection.getRangeAt(0);
        range.deleteContents();
        const textNode = document.createTextNode(text);
        range.insertNode(textNode);
      }
    });
  } catch (e) {
    alert("Не удалось адаптировать текст на этой странице.");
  }
});

// --- ЛОГИКА ТЕМ ОФОРМЛЕНИЯ ---
const themes = {
  cyan: {
    '--bg-color': '#0f111a', '--card-bg': '#1a1d2e', '--border-color': '#2e3456',
    '--main-gradient': 'linear-gradient(135deg, #00ffcc 0%, #00b3ff 100%)',
    '--glow-color': 'rgba(0, 255, 204, 0.25)', '--hint-color': '#75d9cc'
  },
  sunset: {
    '--bg-color': '#1a0f12', '--card-bg': '#2e1a1e', '--border-color': '#562e36',
    '--main-gradient': 'linear-gradient(135deg, #ff4e50 0%, #f9d423 100%)',
    '--glow-color': 'rgba(255, 78, 80, 0.25)', '--hint-color': '#e8a297'
  },
  lime: {
    '--bg-color': '#0f1a11', '--card-bg': '#1a2e1d', '--border-color': '#2e5634',
    '--main-gradient': 'linear-gradient(135deg, #a8ff78 0%, #78ffd6 100%)',
    '--glow-color': 'rgba(168, 255, 120, 0.25)', '--hint-color': '#bce6ab'
  },
  purple: {
    '--bg-color': '#140f1a', '--card-bg': '#221a2e', '--border-color': '#3f2e56',
    '--main-gradient': 'linear-gradient(135deg, #b650ff 0%, #ff50b6 100%)',
    '--glow-color': 'rgba(182, 80, 255, 0.25)', '--hint-color': '#cca3f5'
  }
};

function changeTheme(themeName) {
  const root = document.documentElement;
  const theme = themes[themeName];
  for (const property in theme) root.style.setProperty(property, theme[property]);
  localStorage.setItem('kvedmail_saved_theme', themeName);
}

document.getElementById('themeCyan').addEventListener('click', () => changeTheme('cyan'));
document.getElementById('themeSunset').addEventListener('click', () => changeTheme('sunset'));
document.getElementById('themeLime').addEventListener('click', () => changeTheme('lime'));
document.getElementById('themePurple').addEventListener('click', () => changeTheme('purple'));

// --- ЛОГИКА ПЕРЕКЛЮЧЕНИЯ ВКЛАДОК ---
const tabDefaultBtn = document.getElementById('tabDefaultBtn');
const tabProBtn = document.getElementById('tabProBtn');
const contentDefault = document.getElementById('contentDefault');
const contentPro = document.getElementById('contentPro');

tabDefaultBtn.addEventListener('click', () => {
  tabDefaultBtn.classList.add('active');
  tabProBtn.classList.remove('active');
  contentDefault.classList.add('active');
  contentPro.classList.remove('active');
});

tabProBtn.addEventListener('click', () => {
  tabProBtn.classList.add('active');
  tabDefaultBtn.classList.remove('active');
  contentPro.classList.add('active');
  contentDefault.classList.remove('active');
});
