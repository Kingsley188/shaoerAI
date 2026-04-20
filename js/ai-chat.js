// AI对话模块
const AI_CHAT = {
    useFixedAnswers: true,
    apiKey: '',
    apiEndpoint: 'https://api.x-aio.com/v1/chat/completions',
    modelName: 'kimi-k2.5',
    currentTopic: null,
    currentParams: {},
    conversationHistory: [],

    init() {
        // 默认走固定答案
        // 如需切回真实API，可从localStorage加载自定义密钥
        const customKey = localStorage.getItem('custom_api_key');
        if (customKey) {
            this.apiKey = customKey;
        }
    },

    showApiModal() {
        const modal = document.getElementById('api-config-modal');
        modal.classList.add('show');
    },

    hideApiModal() {
        const modal = document.getElementById('api-config-modal');
        modal.classList.remove('show');
    },

    saveApiKey(key) {
        this.apiKey = key;
        localStorage.setItem('custom_api_key', key);
        this.hideApiModal();
        this.addSystemMessage('✓ 自定义API密钥已保存！');
    },

    setContext(topic, params) {
        this.currentTopic = topic;
        this.currentParams = params;
    },

    async sendMessage(userMessage) {
        // 添加用户消息到界面
        this.addUserMessage(userMessage);

        if (this.useFixedAnswers) {
            const fixedAnswer = this.getFallbackAnswer(userMessage);
            this.addAiMessage(fixedAnswer, true);
            return;
        }

        // 显示加载状态
        const loadingId = this.addLoadingMessage();

        try {
            // 构建系统提示
            const [REDACTED] = this.buildSystemPrompt();

            // 调用x-aio API（OpenAI兼容格式）
            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: this.modelName,
                    messages: [
                        {
                            role: 'system',
                            content: [REDACTED]
                        },
                        {
                            role: 'user',
                            content: userMessage
                        }
                    ],
                    temperature: 0.7,
                    max_tokens: 500
                })
            });

            const data = await response.json();

            if (!response.ok) {
                const errorMessage = data?.message || `API错误: ${response.status}`;
                throw new Error(errorMessage);
            }

            const aiResponse = this.extractAiResponse(data);

            if (!aiResponse) {
                throw new Error('接口已返回，但没有拿到AI回复内容');
            }

            // 移除加载消息
            this.removeMessage(loadingId);

            // 添加AI回复（带打字机效果）
            this.addAiMessage(aiResponse);

        } catch (error) {
            console.error('AI对话错误:', error);
            this.removeMessage(loadingId);

            this.addSystemMessage(`AI接口暂时异常：${error.message}，先用预设答案兜底。`);

            // 使用降级方案（预设答案）
            const fallbackAnswer = this.getFallbackAnswer(userMessage);
            this.addAiMessage(fallbackAnswer, true);
        }
    },

    buildSystemPrompt() {
        const topicNames = {
            friction: '摩擦力',
            sound: '声音传播',
            dissolution: '溶解现象'
        };

        return `你是一个物理学习助手，正在帮助初中一年级学生理解"${topicNames[this.currentTopic]}"。

当前实验参数：${JSON.stringify(this.currentParams)}

请遵循以下原则：
1. 用简单、生动的语言解释，避免复杂的数学公式
2. 多用生活中的例子和比喻
3. 回答要简洁，控制在100字以内
4. 语气要友好、鼓励性
5. 如果学生问题超出当前主题，引导回到主题

记住：你的目标是让初中生觉得物理有趣、易懂。`;
    },

    extractAiResponse(data) {
        const content = data?.choices?.[0]?.message?.content;

        if (typeof content === 'string') {
            return content;
        }

        if (Array.isArray(content)) {
            return content
                .map(item => {
                    if (typeof item === 'string') return item;
                    return item?.text || item?.content || '';
                })
                .join('')
                .trim();
        }

        return '';
    },

    getFallbackAnswer(question) {
        // 预设答案库（API失败时使用）
        const answers = {
            friction: {
                '为什么运动鞋不容易滑': '运动鞋的鞋底是橡胶材质，表面有很多花纹。橡胶和地面之间的摩擦系数大，就像两个粗糙的表面紧紧咬合在一起，所以不容易滑倒。',
                '摩擦力越大越好': '不一定哦！走路时摩擦力大是好事，但骑自行车时，车轮和轴承之间的摩擦力太大就会很费力。所以要看具体情况。',
                '冰面上为什么容易滑': '冰面非常光滑，摩擦系数很小（只有0.05左右）。就像在光滑的玻璃上走路，脚底和地面之间几乎没有"抓力"，所以容易滑倒。',
                '摩擦力有什么用': '摩擦力在生活中太重要了！走路、写字、拿东西都需要摩擦力。没有摩擦力，我们连站都站不稳，东西也会从手里滑落。'
            },
            sound: {
                '为什么先看到闪电': '因为光速比声速快太多了！光速是30万公里/秒，声速只有340米/秒。就像百米赛跑，一个是飞机，一个是自行车，差距太大了。',
                '光速和声速差多少': '光速约是声速的88万倍！光几乎是瞬间到达，而声音要慢慢传播过来。',
                '怎么通过时间差估算距离': '很简单！数一下从看到闪电到听到雷声的秒数，然后乘以340米，就是大概的距离。比如3秒，就是约1000米。',
                '声音在水中传播更快': '对！声音在水中的速度约1500米/秒，比在空气中快4倍多。这是因为水分子排列更紧密，声波传播更容易。'
            },
            dissolution: {
                '糖为什么会消失': '糖没有真正消失，只是变成了肉眼看不见的小分子，均匀地分散在水里。就像把一群人从一个房间分散到整个学校，人还在，只是看不到聚在一起了。',
                '为什么热水溶解糖更快': '温度越高，分子运动越快。热水里的水分子和糖分子都在快速运动，碰撞更频繁，所以溶解更快。就像跑步比走路更快到达目的地。',
                '搅拌为什么能加快溶解': '搅拌让糖分子和水分子接触更充分。不搅拌的话，糖周围的水很快就饱和了，溶解变慢。搅拌就像给它们创造更多见面机会。',
                '溶解后糖去哪了': '糖分子均匀分散在水里，变成了糖水。虽然看不见，但你能尝到甜味，说明糖还在。这就是溶解的神奇之处！'
            }
        };

        // 查找最匹配的答案
        const topicAnswers = answers[this.currentTopic] || {};
        for (const [key, answer] of Object.entries(topicAnswers)) {
            if (question.includes(key)) {
                return answer;
            }
        }

        return '这是个好问题！AI助手正在努力理解中，请稍后再试或换个问题。';
    },

    addUserMessage(text) {
        const chatHistory = document.getElementById('chat-history');
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message user';
        messageDiv.textContent = text;
        chatHistory.appendChild(messageDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;
    },

    addAiMessage(text, isFallback = false) {
        const chatHistory = document.getElementById('chat-history');
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message ai';
        chatHistory.appendChild(messageDiv);

        if (isFallback) {
            messageDiv.textContent = text;
            chatHistory.scrollTop = chatHistory.scrollHeight;
            return;
        }

        // 打字机效果
        let index = 0;
        const typingInterval = setInterval(() => {
            if (index < text.length) {
                messageDiv.textContent = text.substring(0, index + 1);
                index++;
                chatHistory.scrollTop = chatHistory.scrollHeight;
            } else {
                clearInterval(typingInterval);
            }
        }, 30);
    },

    addLoadingMessage() {
        const chatHistory = document.getElementById('chat-history');
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message loading';
        messageDiv.id = 'loading-message';
        messageDiv.textContent = 'AI正在思考...';
        chatHistory.appendChild(messageDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;
        return 'loading-message';
    },

    removeMessage(id) {
        const message = document.getElementById(id);
        if (message) {
            message.remove();
        }
    },

    addSystemMessage(text) {
        const chatHistory = document.getElementById('chat-history');
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message ai';
        messageDiv.style.fontStyle = 'italic';
        messageDiv.style.opacity = '0.8';
        messageDiv.textContent = text;
        chatHistory.appendChild(messageDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;
    },

    clearHistory() {
        const chatHistory = document.getElementById('chat-history');
        chatHistory.innerHTML = '<div class="text-sm text-gray-400 text-center py-4">点击下方问题或输入你的疑问</div>';
    }
};

// 全局函数（供HTML调用）
function sendMessage() {
    const input = document.getElementById('user-input');
    const message = input.value.trim();
    if (message) {
        AI_CHAT.sendMessage(message);
        input.value = '';
    }
}

function saveApiKey() {
    const input = document.getElementById('api-key-input');
    const key = input.value.trim();
    if (key) {
        AI_CHAT.saveApiKey(key);
        input.value = '';
    } else {
        alert('请输入有效的API密钥');
    }
}

function closeApiModal() {
    AI_CHAT.hideApiModal();
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    AI_CHAT.init();
});
