// ============================================
// DETECTOR IA - SCRIPT PRINCIPAL
// ============================================

// ===== CONFIGURACIÓN Y DATOS =====

// Palabras y frases típicamente usadas por IAs (GPT, Claude, etc.)
const AI_INDICATORS = {
    // Conectores formales muy usados por IA
    formalConnectors: [
        'asimismo', 'por consiguiente', 'en consecuencia', 'no obstante',
        'sin embargo', 'por ende', 'en virtud de', 'a fin de',
        'con el propósito de', 'en aras de', 'cabe mencionar',
        'es importante destacar', 'vale la pena señalar', 'conviene recordar'
    ],
    
    // Palabras de transición muy estructuradas
    transitions: [
        'primeramente', 'seguidamente', 'posteriormente', 'finalmente',
        'en primer lugar', 'en segundo lugar', 'en conclusión',
        'para concluir', 'en resumen', 'en definitiva', 'en síntesis'
    ],
    
    // Frases introductorias típicas de IA
    introductoryPhrases: [
        'es fundamental', 'es crucial', 'es esencial', 'es importante destacar',
        'cabe destacar', 'resulta evidente', 'se puede observar',
        'es necesario señalar', 'conviene mencionar', 'es relevante'
    ],
    
    // Palabras técnicas/formales comunes en IA
    formalWords: [
        'optimización', 'implementación', 'metodología', 'paradigma',
        'perspectiva', 'enfoque', 'estrategia', 'contexto', 'ámbito',
        'dimensión', 'aspecto', 'factor', 'elemento', 'componente'
    ]
};

// Diccionario de sugerencias de reemplazo
const REPLACEMENT_SUGGESTIONS = {
    'asimismo': ['además', 'también', 'igualmente'],
    'por consiguiente': ['entonces', 'así que', 'por eso'],
    'no obstante': ['pero', 'aunque', 'aún así'],
    'sin embargo': ['pero', 'aunque', 'aún así'],
    'por ende': ['por eso', 'así que', 'entonces'],
    'en consecuencia': ['por eso', 'así que', 'como resultado'],
    'a fin de': ['para', 'con el fin de'],
    'con el propósito de': ['para', 'buscando'],
    'es fundamental': ['es muy importante', 'es clave', 'es necesario'],
    'es crucial': ['es muy importante', 'es vital', 'es necesario'],
    'es esencial': ['es necesario', 'hace falta', 'se necesita'],
    'en conclusión': ['para terminar', 'para cerrar', 'en resumen'],
    'para concluir': ['para terminar', 'finalmente', 'al final'],
    'cabe mencionar': ['vale decir', 'hay que decir', 'menciono que'],
    'resulta evidente': ['es claro', 'se ve que', 'es obvio'],
    'conviene recordar': ['recordemos que', 'no olvidemos que', 'tengamos en cuenta'],
    'implementación': ['aplicación', 'puesta en práctica', 'uso'],
    'metodología': ['método', 'forma', 'manera'],
    'paradigma': ['modelo', 'enfoque', 'visión'],
    'optimización': ['mejora', 'perfeccionamiento'],
    'perspectiva': ['punto de vista', 'visión', 'enfoque']
};

// Listas en inglés para textos no españoles
const AI_INDICATORS_EN = {
    formalConnectors: [
        'moreover','furthermore','nevertheless','however','therefore','thus','consequently','in addition','in contrast','on the other hand','as a result'
    ],
    transitions: [
        'first','second','third','finally','in conclusion','to conclude','in summary','in essence','overall','ultimately'
    ],
    introductoryPhrases: [
        'it is important to note','it is essential','it is crucial','it is worth noting','it is evident','it can be observed','it is necessary to','it is relevant to'
    ],
    formalWords: [
        'optimization','implementation','methodology','paradigm','perspective','framework','strategy','context','domain','dimension','component','factor','element'
    ]
};

function detectLanguageSimple(text) {
    const esStops = ['el','la','de','que','y','en','los','del','se','las','por','para','con','una','su','al'];
    const enStops = ['the','and','of','to','in','that','is','for','on','as','with','by','from','this','it'];
    const tokens = text.toLowerCase().split(/\s+/).filter(Boolean);
    let es = 0, en = 0;
    tokens.forEach(t => {
        if (esStops.includes(t)) es++;
        if (enStops.includes(t)) en++;
    });
    // Umbral algo más estricto para inglés para evitar falsos positivos
    if (en > es * 1.3) return 'en';
    if (es > en * 1.1) return 'es';
    return 'es'; // por defecto español
}

// ===== REFERENCIAS AL DOM =====
const textInput = document.getElementById('textInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const clearBtn = document.getElementById('clearBtn');
const charCount = document.getElementById('charCount');
const results = document.getElementById('results');
const aiPercentage = document.getElementById('aiPercentage');
const progressBar = document.getElementById('progressBar');
const verdict = document.getElementById('verdict');
const wordCount = document.getElementById('wordCount');
const suspiciousPhrases = document.getElementById('suspiciousPhrases');
const formalityLevel = document.getElementById('formalityLevel');
const indicatorsList = document.getElementById('indicatorsList');
const replacementList = document.getElementById('replacementList');
const tipsList = document.getElementById('tipsList');
const summaryList = document.getElementById('summaryList');

// Modo de la app (false = Freemium, true = Premium)
let isPremium = false;
const modeToggle = document.getElementById('modeToggle');
const modeKnob = document.getElementById('modeKnob');
const modeIcon = document.getElementById('modeIcon');
const modeBackgroundIcon = document.getElementById('modeBackgroundIcon');
const modeLabel = document.getElementById('modeLabel');

// ===== EVENT LISTENERS =====

// Contador de caracteres en tiempo real
textInput.addEventListener('input', () => {
    const length = textInput.value.length;
    charCount.textContent = `${length} caracteres`;
    
    // Habilitar/deshabilitar botón según longitud mínima
    analyzeBtn.disabled = length < 50;
});

// Botón de limpiar
clearBtn.addEventListener('click', () => {
    textInput.value = '';
    charCount.textContent = '0 caracteres';
    results.classList.add('hidden');
    analyzeBtn.disabled = true;
});

// Toggle Freemium / Premium visual y lógico
if (modeToggle && modeKnob && modeIcon && modeBackgroundIcon && modeLabel) {
    modeToggle.addEventListener('click', () => {
        isPremium = !isPremium;

        if (isPremium) {
            // Estilo premium neutro
            modeToggle.classList.remove('bg-gray-200');
            modeToggle.classList.add('bg-gray-800');
            modeKnob.style.transform = 'translateX(2.25rem)';
            modeIcon.textContent = 'PR';
            modeBackgroundIcon.textContent = 'PR';
            modeIcon.classList.remove('text-gray-600');
            modeIcon.classList.add('text-white');
            modeBackgroundIcon.classList.remove('text-gray-500');
            modeBackgroundIcon.classList.add('text-gray-200');
            modeLabel.textContent = 'Modo Premium: análisis extendido y más detallado.';
        } else {
            // Estilo freemium neutro
            modeToggle.classList.remove('bg-gray-800');
            modeToggle.classList.add('bg-gray-200');
            modeKnob.style.transform = 'translateX(0)';
            modeIcon.textContent = 'FR';
            modeBackgroundIcon.textContent = 'FR';
            modeIcon.classList.remove('text-white');
            modeIcon.classList.add('text-gray-600');
            modeBackgroundIcon.classList.remove('text-gray-200');
            modeBackgroundIcon.classList.add('text-gray-500');
            modeLabel.textContent = 'Modo Freemium: análisis básico con sensibilidad estricta.';
        }
    });
}


// Botón de analizar
analyzeBtn.addEventListener('click', async () => {
    const text = textInput.value.trim();
    
    if (text.length < 50) {
        alert('Por favor, ingresa al menos 50 caracteres para analizar.');
        return;
    }
    
    try {
        await analyzeText(text);
    } catch (err) {
        console.error('Error en el análisis:', err);
        displayResults(
            0,
            text.split(/\s+/).length,
            [],
            ['Error durante el análisis'],
            [],
            {
                idioma: 'Desconocido',
                parrafos: (text.split(/\n{2,}/).filter(p=>p.trim().length>0).length || 0),
                palabras: text.split(/\s+/).length
            }
        );
    }
    
    results.classList.remove('hidden');
    setTimeout(() => {
        results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
});

// ===== FUNCIÓN PRINCIPAL DE ANÁLISIS =====

/**
 * Analiza el texto ingresado y calcula la probabilidad de ser generado por IA
 * @param {string} text - Texto a analizar
 */
async function analyzeText(text) {
    try {
        const cleanText = text.toLowerCase();
        const words = text.split(/\s+/).filter(Boolean);
        const sentences = text
            .split(/[.!?]+/)
            .map(s => s.trim())
            .filter(s => s.length > 0);
        const paragraphs = text
            .split(/\n{2,}/)
            .map(p => p.trim())
            .filter(p => p.length > 0);

        const lang = detectLanguageSimple(text);
        const IND = (lang === 'en') ? AI_INDICATORS_EN : AI_INDICATORS;

        let aiScore = 0;
        let maxScore = 0;
        const indicators = [];
        const foundPhrases = [];
        const highFreqWords = [];

        // 1) Conectores formales (muy agresivo)
        let formalConnectorCount = 0;
        (IND.formalConnectors || []).forEach(connector => {
            const regex = new RegExp(`\\b${connector}\\b`, 'gi');
            const matches = text.match(regex);
            if (matches) {
                formalConnectorCount += matches.length;
                foundPhrases.push({ phrase: connector, count: matches.length, type: 'conector' });
            }
        });
        const connectorRatio = words.length ? (formalConnectorCount / words.length) * 100 : 0;
        if (connectorRatio > 0.4) {          // antes > ~1%
            aiScore += 25;
            indicators.push('Alto uso de conectores formales');
        } else if (connectorRatio > 0.15) {
            aiScore += 12;
            indicators.push('Uso moderado de conectores formales');
        }
        maxScore += 25;

        // 2) Transiciones muy organizadas
        let transitionCount = 0;
        (IND.transitions || []).forEach(tr => {
            const regex = new RegExp(`\\b${tr}\\b`, 'gi');
            const matches = text.match(regex);
            if (matches) {
                transitionCount += matches.length;
                foundPhrases.push({ phrase: tr, count: matches.length, type: 'transicion' });
            }
        });
        const transitionsPerSentence = sentences.length ? transitionCount / sentences.length : 0;
        if (transitionsPerSentence > 0.18) { // umbral bajo
            aiScore += 28;
            indicators.push('Muchas transiciones estructuradas');
        } else if (transitionsPerSentence > 0.08) {
            aiScore += 14;
            indicators.push('Varias transiciones organizadas');
        }
        maxScore += 28;

        // 3) Frases introductorias típicas IA
        let introCount = 0;
        (IND.introductoryPhrases || []).forEach(fr => {
            const regex = new RegExp(`\\b${fr}\\b`, 'gi');
            const matches = text.match(regex);
            if (matches) {
                introCount += matches.length;
                foundPhrases.push({ phrase: fr, count: matches.length, type: 'intro' });
            }
        });
        if (introCount >= 2) {
            aiScore += 18;
            indicators.push('Varias frases típicas de IA');
        } else if (introCount > 0) {
            aiScore += 9;
            indicators.push('Alguna frase típica de IA');
        }
        maxScore += 18;

        // 4) Vocabulario técnico / formal
        let formalWordCount = 0;
        (IND.formalWords || []).forEach(w => {
            const regex = new RegExp(`\\b${w}\\b`, 'gi');
            const matches = text.match(regex);
            if (matches) {
                formalWordCount += matches.length;
                foundPhrases.push({ phrase: w, count: matches.length, type: 'formal' });
            }
        });
        const formalRatio = words.length ? (formalWordCount / words.length) * 100 : 0;
        if (formalRatio > 1.2) {
            aiScore += 24;
            indicators.push('Vocabulario muy técnico/formal');
        } else if (formalRatio > 0.6) {
            aiScore += 12;
            indicators.push('Cierto nivel de vocabulario técnico');
        }
        maxScore += 24;

        // 5) Uniformidad de oraciones (muy sospechoso)
        const sentenceLengths = sentences
            .map(s => s.split(/\s+/).filter(Boolean).length)
            .filter(len => len > 0);

        if (sentenceLengths.length > 3) {
            const avg = sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length;
            const variance = sentenceLengths.reduce((sum, len) => sum + Math.pow(len - avg, 2), 0) / sentenceLengths.length;
            const stdDev = Math.sqrt(variance);
            const minLen = Math.min(...sentenceLengths);
            const maxLenVal = Math.max(...sentenceLengths);
            const burstiness = avg ? (maxLenVal - minLen) / avg : 0;

            // En modo Freemium exigimos uniformidad muy clara; en Premium somos más sensibles
            const stdThresholdStrong = isPremium ? 9 : 7;
            const burstStrong = isPremium ? 1.3 : 1.1;
            const stdThresholdSoft = isPremium ? 12 : 10;
            const burstSoft = isPremium ? 1.7 : 1.5;

            if (stdDev < stdThresholdStrong && burstiness < burstStrong) {
                aiScore += 26;
                indicators.push('Oraciones muy uniformes y poco variadas');
            } else if (stdDev < stdThresholdSoft && burstiness < burstSoft) {
                aiScore += 13;
                indicators.push('Oraciones relativamente uniformes');
            }
        }
        maxScore += 26;

        // 6) Párrafos largos y regulares
        if (paragraphs.length > 1) {
            const paragraphLengths = paragraphs
                .map(p => p.split(/\s+/).filter(Boolean).length);
            const pAvg = paragraphLengths.reduce((a, b) => a + b, 0) / paragraphLengths.length;
            const pVar = paragraphLengths.reduce((s, l) => s + Math.pow(l - pAvg, 2), 0) / paragraphLengths.length;
            const pStd = Math.sqrt(pVar);
            if (pAvg > 50 && pStd < 25) {
                aiScore += 18;
                indicators.push('Párrafos largos y de longitud similar');
            } else if (pAvg > 35 && pStd < 30) {
                aiScore += 9;
                indicators.push('Párrafos relativamente uniformes');
            }
        }
        maxScore += 18;

        // 7) Disclaimer / frases explícitas de IA
        const disclaimerRegex = /(como modelo de ia|como ia|as an ai|as a language model)/gi;
        if (disclaimerRegex.test(text)) {
            aiScore += 40;
            indicators.push('Disclaimer típico de modelo de IA');
        }
        maxScore += 40;

        // 8) Texto largo y muy “limpio” (penalización base, estilo ZeroGPT)
        if (words.length > 150) {
            aiScore += isPremium ? 25 : 20;
            indicators.push('Texto largo, muy fluido y neutro');
        } else if (words.length > 80) {
            aiScore += isPremium ? 14 : 10;
            indicators.push('Texto relativamente largo y pulido');
        }
        maxScore += isPremium ? 25 : 20;

        // Cálculo base
        let percentage = 0;
        if (maxScore > 0) {
            percentage = (aiScore / maxScore) * 100;
        }

        // --- MODO AÚN MÁS AGRESIVO (base freemium) ---
        // 1) Forzar mínimos más altos según longitud
        if (words.length > 200 && percentage < 80) {
            percentage = 80;
        } else if (words.length > 120 && percentage < 65) {
            percentage = 65;
        } else if (words.length > 80 && percentage < 45) {
            percentage = 45;
        }

        // 2) Empujar todo el rango medio hacia arriba
        // Ajustes diferentes según modo
        if (isPremium) {
            // Premium: aún más agresivo y con empuje fuerte arriba
            if (percentage >= 40 && percentage < 70) {
                percentage = 40 + (percentage - 40) * 1.6;
            }
            if (percentage >= 70) {
                const extra = (100 - percentage) * 0.65;
                percentage = percentage + extra;
            }
        } else {
            // Freemium: versión fuerte pero un poco más contenida
            if (percentage >= 40 && percentage < 70) {
                percentage = 40 + (percentage - 40) * 1.3;
            }
            if (percentage >= 75) {
                const extra = (100 - percentage) * 0.45;
                percentage = percentage + extra;
            }
        }

        // Redondear y limitar
        percentage = Math.round(Math.max(0, Math.min(100, percentage)));

        const simple = {
            idioma: (lang === 'en' ? 'Inglés' : 'Español'),
            parrafos: paragraphs.length || 0,
            palabras: words.length
        };

        displayResults(percentage, words.length, foundPhrases, indicators, highFreqWords, simple);
    } catch (e) {
        console.error('Fallo interno del analizador:', e);
        const wordsLen = (text.split(/\s+/) || []).length;
        const paragraphsLen = (text.split(/\n{2,}/).filter(p => p.trim().length > 0) || []).length;
        displayResults(0, wordsLen, [], ['Error interno del analizador'], [], { idioma: 'Desconocido', parrafos: paragraphsLen, palabras: wordsLen });
    }
}

// ===== FUNCIÓN PARA MOSTRAR RESULTADOS =====

/**
 * Muestra los resultados del análisis en la interfaz
 * @param {number} percentage - Porcentaje de probabilidad de IA
 * @param {number} totalWords - Número total de palabras
 * @param {Array} foundPhrases - Frases sospechosas encontradas
 * @param {Array} indicators - Indicadores detectados
 * @param {Array} highFreqWords - Palabras con alta frecuencia
 */
function displayResults(percentage, totalWords, foundPhrases, indicators, highFreqWords, simpleSummary = {}) {
    
    // 1. Mostrar porcentaje con animación
    aiPercentage.textContent = `${percentage}%`;
    
    // 2. Animar barra de progreso
    setTimeout(() => {
        progressBar.style.width = `${percentage}%`;
        
        // Color según porcentaje
        if (percentage < 30) {
            progressBar.className = 'h-full rounded-full transition-all duration-1000 ease-out flex items-center justify-end px-2 bg-gradient-to-r from-green-400 to-green-600';
        } else if (percentage < 60) {
            progressBar.className = 'h-full rounded-full transition-all duration-1000 ease-out flex items-center justify-end px-2 bg-gradient-to-r from-yellow-400 to-orange-500';
        } else {
            progressBar.className = 'h-full rounded-full transition-all duration-1000 ease-out flex items-center justify-end px-2 bg-gradient-to-r from-red-400 to-red-600';
        }
    }, 100);
    
    // 3. Veredicto
    let verdictText = '';
    let verdictClass = '';
    
    if (percentage < 30) {
        verdictText = '✅ Probablemente escrito por humano';
        verdictClass = 'bg-green-100 text-green-800 border-2 border-green-300';
    } else if (percentage < 60) {
        verdictText = '⚠️ Posiblemente contiene elementos de IA';
        verdictClass = 'bg-yellow-100 text-yellow-800 border-2 border-yellow-300';
    } else {
        verdictText = '🤖 Alta probabilidad de ser generado por IA';
        verdictClass = 'bg-red-100 text-red-800 border-2 border-red-300';
    }
    
    verdict.className = `p-4 rounded-xl mb-6 ${verdictClass}`;
    verdict.querySelector('p').textContent = verdictText;
    
    // 4. Estadísticas
    wordCount.textContent = totalWords;
    suspiciousPhrases.textContent = foundPhrases.length;
    
    // Nivel de formalidad
    const formalityScore = (foundPhrases.length / Math.max(1, totalWords)) * 100;
    let formality = '';
    if (formalityScore > 5) formality = 'Muy Alto';
    else if (formalityScore > 3) formality = 'Alto';
    else if (formalityScore > 1.5) formality = 'Medio';
    else formality = 'Bajo';
    formalityLevel.textContent = formality;
    
    // 5. Resumen simple
    if (summaryList) {
        summaryList.innerHTML = '';
        const items = [
            ['Idioma', simpleSummary.idioma || '-'],
            ['Párrafos', simpleSummary.parrafos ?? '-'],
            ['Palabras', simpleSummary.palabras ?? '-']
        ];
        items.forEach(([label, val]) => {
            const row = document.createElement('div');
            row.className = 'flex justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2';
            row.innerHTML = `<span class="text-slate-600">${label}</span><span class="font-semibold text-slate-800">${val}</span>`;
            summaryList.appendChild(row);
        });
    }

    // 6. Lista de indicadores
    indicatorsList.innerHTML = '';
    if (indicators.length > 0) {
        indicators.forEach(indicator => {
            const div = document.createElement('div');
            div.className = 'flex items-start space-x-2 text-gray-700';
            div.innerHTML = `
                <span class="text-primary">•</span>
                <span>${indicator}</span>
            `;
            indicatorsList.appendChild(div);
        });
    } else {
        indicatorsList.innerHTML = '<p class="text-gray-500 italic">No se detectaron indicadores significativos</p>';
    }
    
    // 7. Sugerencias de reemplazo
    replacementList.innerHTML = '';
    const uniquePhrases = {};
    
    foundPhrases.forEach(item => {
        if (!uniquePhrases[item.phrase]) {
            uniquePhrases[item.phrase] = item.count;
        }
    });
    
    const sortedPhrases = Object.entries(uniquePhrases)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);
    
    if (sortedPhrases.length > 0) {
        sortedPhrases.forEach(([phrase, count]) => {
            const suggestions = REPLACEMENT_SUGGESTIONS[phrase.toLowerCase()];
            
            if (suggestions) {
                const div = document.createElement('div');
                div.className = 'bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border-l-4 border-primary';
                div.innerHTML = `
                    <div class="flex flex-wrap items-center gap-2 mb-2">
                        <span class="font-semibold text-red-600">"${phrase}"</span>
                        <span class="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">${count}x</span>
                        <span class="text-gray-500">→</span>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        ${suggestions.map(sug => `
                            <span class="bg-white px-3 py-1 rounded-full text-sm text-green-700 border border-green-200">
                                "${sug}"
                            </span>
                        `).join('')}
                    </div>
                `;
                replacementList.appendChild(div);
            }
        });
    } else {
        replacementList.innerHTML = '<p class="text-gray-500 italic">No se encontraron frases específicas para reemplazar</p>';
    }
    
    // 8. Consejos generales
    const tips = generateTips(percentage, highFreqWords);
    tipsList.innerHTML = '';
    tips.forEach(tip => {
        const li = document.createElement('li');
        li.className = 'flex items-start space-x-2 text-gray-700';
        li.innerHTML = `
            <span class="text-green-600 font-bold">✓</span>
            <span>${tip}</span>
        `;
        tipsList.appendChild(li);
    });
}

// ===== FUNCIÓN PARA GENERAR CONSEJOS =====

/**
 * Genera consejos personalizados según el análisis
 * @param {number} percentage - Porcentaje de IA detectado
 * @param {Array} highFreqWords - Palabras muy repetidas
 * @returns {Array} - Array de consejos
 */
function generateTips(percentage, highFreqWords) {
    const tips = [];
    
    if (percentage > 60) {
        tips.push('Usa un lenguaje más coloquial y natural, como si hablaras con un amigo');
        tips.push('Varía la longitud de tus oraciones (algunas cortas, otras largas)');
        tips.push('Añade opiniones personales o experiencias propias');
        tips.push('Usa contracciones y expresiones informales cuando sea apropiado');
    }
    
    if (percentage > 40) {
        tips.push('Evita conectores demasiado formales; usa palabras más simples');
        tips.push('Rompe la estructura rígida: no todas las oraciones deben seguir el mismo patrón');
        tips.push('Incluye preguntas retóricas o exclamaciones para dar dinamismo');
    }
    
    if (highFreqWords.length > 0) {
        const topWord = highFreqWords[0][0];
        tips.push(`La palabra "${topWord}" se repite mucho. Busca sinónimos o reformula algunas frases`);
    }
    
    tips.push('Lee el texto en voz alta para detectar frases que suenen poco naturales');
    tips.push('Añade ejemplos concretos o anécdotas para hacer el texto más personal');
    tips.push('Divide párrafos muy largos en secciones más pequeñas y digestibles');
    
    return tips;
}

// ===== INICIALIZACIÓN =====

// Deshabilitar botón al cargar si no hay texto
if (textInput.value.length < 50) {
    analyzeBtn.disabled = true;
}
