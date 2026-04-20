// 主逻辑和路由
let currentSimulation = null;
let p5Instance = null;
let isAnimationRunning = true;
let speedMultiplier = 1;

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    // 默认加载摩擦力主题
    switchTopic('friction');
});

// 切换主题
function switchTopic(topic) {
    // 更新导航按钮状态
    document.querySelectorAll('.topic-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.topic === topic) {
            btn.classList.add('active');
        }
    });

    // 销毁旧的p5实例
    if (p5Instance) {
        p5Instance.remove();
        p5Instance = null;
    }

    // 创建新的模拟
    switch (topic) {
        case 'friction':
            currentSimulation = new FrictionSimulation();
            break;
        case 'sound':
            currentSimulation = new SoundSimulation();
            break;
        case 'dissolution':
            currentSimulation = new DissolutionSimulation();
            break;
    }

    // 创建p5实例
    const sketch = (p) => {
        p.setup = () => {
            const canvas = p.createCanvas(700, 400);
            canvas.parent('canvas-container');
            currentSimulation.setup(p);
        };

        p.draw = () => {
            currentSimulation.update();
            currentSimulation.draw(p);
        };
    };

    p5Instance = new p5(sketch);

    // 更新控制面板
    updateControls();

    // 更新知识点卡片
    updateKnowledgeCard();

    // 更新预设问题
    updatePresetQuestions();

    // 更新AI上下文
    AI_CHAT.setContext(topic, getCurrentParams());

    // 清空对话历史
    AI_CHAT.clearHistory();

    // 重置动画状态
    isAnimationRunning = true;
    updatePlayPauseButton();
}

// 更新控制面板
function updateControls() {
    const container = document.getElementById('controls-container');
    container.innerHTML = '';

    const controls = currentSimulation.getControls();

    controls.forEach(control => {
        const controlDiv = document.createElement('div');
        controlDiv.className = 'slider-container';

        if (control.type === 'slider') {
            const label = document.createElement('div');
            label.className = 'slider-label';
            label.innerHTML = `
                <span>${control.label}</span>
                <span class="slider-value" id="${control.id}-value">${control.value}${control.unit || ''}</span>
            `;

            const slider = document.createElement('input');
            slider.type = 'range';
            slider.id = control.id;
            slider.min = control.min;
            slider.max = control.max;
            slider.step = control.step;
            slider.value = control.value;

            slider.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                document.getElementById(`${control.id}-value`).textContent = value + (control.unit || '');
                control.onChange(value);
                AI_CHAT.setContext(getCurrentTopic(), getCurrentParams());
            });

            controlDiv.appendChild(label);
            controlDiv.appendChild(slider);
        } else if (control.type === 'select') {
            const label = document.createElement('div');
            label.className = 'slider-label';
            label.innerHTML = `<span>${control.label}</span>`;

            const select = document.createElement('select');
            select.id = control.id;
            select.className = 'w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-sm mt-2 focus:outline-none focus:border-blue-500';

            control.options.forEach(option => {
                const optionElement = document.createElement('option');
                optionElement.value = option.value;
                optionElement.textContent = option.label;
                if (option.value === control.value) {
                    optionElement.selected = true;
                }
                select.appendChild(optionElement);
            });

            select.addEventListener('change', (e) => {
                control.onChange(e.target.value);
                AI_CHAT.setContext(getCurrentTopic(), getCurrentParams());
            });

            controlDiv.appendChild(label);
            controlDiv.appendChild(select);
        }

        container.appendChild(controlDiv);
    });
}

// 更新知识点卡片
function updateKnowledgeCard() {
    const card = document.getElementById('knowledge-card');
    card.textContent = currentSimulation.getKnowledge();
}

// 更新预设问题
function updatePresetQuestions() {
    const container = document.getElementById('preset-questions');
    container.innerHTML = '';

    const questions = currentSimulation.getPresetQuestions();

    questions.forEach(question => {
        const button = document.createElement('button');
        button.className = 'preset-question-btn';
        button.textContent = question;
        button.onclick = () => {
            AI_CHAT.sendMessage(question);
        };
        container.appendChild(button);
    });
}

// 获取当前主题
function getCurrentTopic() {
    const activeBtn = document.querySelector('.topic-btn.active');
    return activeBtn ? activeBtn.dataset.topic : 'friction';
}

// 获取当前参数
function getCurrentParams() {
    const params = {};
    const controls = currentSimulation.getControls();

    controls.forEach(control => {
        const element = document.getElementById(control.id);
        if (element) {
            params[control.label] = element.value;
        }
    });

    return params;
}

// 动画控制
function toggleAnimation() {
    if (currentSimulation) {
        isAnimationRunning = currentSimulation.togglePause();
        updatePlayPauseButton();
    }
}

function updatePlayPauseButton() {
    const btn = document.getElementById('playPauseBtn');
    if (isAnimationRunning) {
        btn.textContent = '⏸️ 暂停';
    } else {
        btn.textContent = '▶️ 播放';
    }
}

function resetAnimation() {
    if (currentSimulation) {
        currentSimulation.reset();
        isAnimationRunning = true;
        updatePlayPauseButton();
    }
}

function toggleSpeed() {
    const speeds = [1, 0.5, 2];
    const currentIndex = speeds.indexOf(speedMultiplier);
    const nextIndex = (currentIndex + 1) % speeds.length;
    speedMultiplier = speeds[nextIndex];

    if (currentSimulation) {
        currentSimulation.setSpeed(speedMultiplier);
    }

    const btn = document.getElementById('speedBtn');
    const labels = ['🐢 慢速', '▶️ 正常', '⚡ 快速'];
    btn.textContent = labels[nextIndex];
}

// 键盘快捷键
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        toggleAnimation();
    } else if (e.code === 'KeyR') {
        e.preventDefault();
        resetAnimation();
    } else if (e.code === 'Digit1') {
        switchTopic('friction');
    } else if (e.code === 'Digit2') {
        switchTopic('sound');
    } else if (e.code === 'Digit3') {
        switchTopic('dissolution');
    }
});
