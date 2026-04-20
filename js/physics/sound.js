// 声音传播模拟
class SoundSimulation {
    constructor() {
        this.distance = 1000; // 观察者距离（米）
        this.lightSpeed = 300000000; // 光速 m/s
        this.soundSpeed = 340; // 声速 m/s
        this.isRunning = false;
        this.speedMultiplier = 1;

        // 动画状态
        this.animationTime = 0;
        this.lightningTime = 0;
        this.lightReached = false;
        this.soundReached = false;
        this.showLightning = false;

        // 闪电路径
        this.lightningPath = [];
        this.lightningBranches = []; // 闪电分支
        this.generateLightning();

        // 声波圆圈
        this.soundWaves = [];

        // 光波效果
        this.lightWave = null;

        // 云朵
        this.clouds = [];
        this.initClouds();
    }

    initClouds() {
        // 生成云朵
        for (let i = 0; i < 5; i++) {
            this.clouds.push({
                x: Math.random() * 700,
                y: Math.random() * 100 + 20,
                size: Math.random() * 40 + 30,
                alpha: Math.random() * 100 + 50
            });
        }
    }

    setup(p) {
        this.p = p;
        this.canvasWidth = 700;
        this.canvasHeight = 400;
    }

    generateLightning() {
        this.lightningPath = [];
        this.lightningBranches = [];
        let x = 150;
        let y = 50;
        this.lightningPath.push({ x, y });

        // 生成主闪电路径（更曲折）
        while (y < 200) {
            x += (Math.random() - 0.5) * 50;
            y += Math.random() * 25 + 15;
            this.lightningPath.push({ x, y });

            // 随机生成分支
            if (Math.random() < 0.3 && this.lightningBranches.length < 5) {
                const branch = [];
                let bx = x;
                let by = y;
                for (let i = 0; i < 3; i++) {
                    bx += (Math.random() - 0.5) * 40;
                    by += Math.random() * 20 + 10;
                    branch.push({ x: bx, y: by });
                }
                this.lightningBranches.push(branch);
            }
        }
    }

    update() {
        if (!this.isRunning) return;

        const dt = 0.016 * this.speedMultiplier;
        this.animationTime += dt;

        // 闪电持续时间（延长到1.5秒，让大家看清楚）
        this.showLightning = this.animationTime < 1.5;
        if (this.showLightning) {
            this.lightningTime = this.animationTime;
        }

        // 光速传播（几乎瞬间）
        const lightTime = this.distance / this.lightSpeed;
        if (this.animationTime >= lightTime && !this.lightReached) {
            this.lightReached = true;
            // 创建光波效果
            this.lightWave = {
                x: 150,
                radius: 0,
                maxRadius: this.distance * 0.5,
                alpha: 1.0
            };
        }

        // 更新光波
        if (this.lightWave) {
            this.lightWave.radius += this.lightSpeed * dt * 0.001;
            this.lightWave.alpha -= 0.02;
            if (this.lightWave.alpha <= 0) {
                this.lightWave = null;
            }
        }

        // 声速传播（在闪电结束后才开始计算声音）
        const soundTime = 1.5 + (this.distance / this.soundSpeed);
        if (this.animationTime >= soundTime && !this.soundReached) {
            this.soundReached = true;
        }

        // 更新声波（闪电结束后才开始）
        if (this.animationTime > 1.5) {
            const soundProgress = (this.animationTime - 1.5) * this.soundSpeed;
            if (soundProgress < this.distance && this.animationTime % 0.15 < dt) {
                this.soundWaves.push({
                    radius: 0,
                    maxRadius: this.distance * 0.5,
                    alpha: 1.0
                });
            }
        }

        this.soundWaves = this.soundWaves.filter(wave => {
            wave.radius += this.soundSpeed * dt * 0.3;
            wave.alpha -= 0.008;
            return wave.alpha > 0 && wave.radius < wave.maxRadius;
        });

        // 自动重置
        if (this.animationTime > soundTime + 2) {
            this.reset();
            this.isRunning = true;
        }
    }

    draw(p) {
        // 夜空渐变背景
        for (let y = 0; y < 200; y += 5) {
            const alpha = p.map(y, 0, 200, 15, 30);
            p.fill(15, 23, 42, alpha);
            p.noStroke();
            p.rect(0, y, this.canvasWidth, 5);
        }

        // 绘制云朵
        this.clouds.forEach(cloud => {
            p.fill(100, 116, 139, cloud.alpha);
            p.noStroke();
            p.ellipse(cloud.x, cloud.y, cloud.size * 1.5, cloud.size);
            p.ellipse(cloud.x - cloud.size * 0.3, cloud.y, cloud.size, cloud.size * 0.8);
            p.ellipse(cloud.x + cloud.size * 0.3, cloud.y, cloud.size, cloud.size * 0.8);
        });

        // 地面
        p.fill(30, 41, 59);
        p.noStroke();
        p.rect(0, 200, this.canvasWidth, 200);

        // 地面纹理
        p.stroke(100, 116, 139, 50);
        p.strokeWeight(1);
        for (let i = 0; i < this.canvasWidth; i += 40) {
            p.line(i, 200, i + 20, 400);
        }

        // 绘制观察者
        const observerX = 550;
        const observerY = 250;

        // 观察者阴影
        p.fill(0, 0, 0, 50);
        p.ellipse(observerX, 280, 40, 15);

        // 观察者（小人）
        p.fill(251, 191, 36);
        p.noStroke();
        p.circle(observerX, observerY - 30, 30);

        // 眼睛
        p.fill(0);
        p.circle(observerX - 6, observerY - 30, 5);
        p.circle(observerX + 6, observerY - 30, 5);

        // 身体
        p.fill(59, 130, 246);
        p.rect(observerX - 12, observerY - 20, 24, 35, 5);

        // 腿
        p.rect(observerX - 10, observerY + 15, 8, 20, 3);
        p.rect(observerX + 2, observerY + 15, 8, 20, 3);

        // 距离标注（更明显）
        p.stroke(148, 163, 184);
        p.strokeWeight(2);
        p.drawingContext.setLineDash([5, 5]);
        p.line(150, 220, observerX, 220);
        p.drawingContext.setLineDash([]);

        // 距离标签
        p.fill(148, 163, 184, 200);
        p.noStroke();
        p.rect((150 + observerX) / 2 - 40, 200, 80, 25, 5);
        p.fill(255);
        p.textSize(14);
        p.textAlign(p.CENTER);
        p.text(`${this.distance}米`, (150 + observerX) / 2, 217);

        // 绘制光波（瞬间传播效果）
        if (this.lightWave) {
            p.noFill();
            p.stroke(253, 224, 71, this.lightWave.alpha * 200);
            p.strokeWeight(3);
            p.circle(150, 150, this.lightWave.radius * 2);
            p.stroke(253, 224, 71, this.lightWave.alpha * 100);
            p.strokeWeight(6);
            p.circle(150, 150, this.lightWave.radius * 2 + 10);
        }

        // 绘制闪电（更震撼）
        if (this.showLightning) {
            // 闪电光晕（多层）
            p.noStroke();
            p.fill(253, 224, 71, 150);
            p.circle(150, 150, 150);
            p.fill(253, 224, 71, 80);
            p.circle(150, 150, 200);
            p.fill(253, 224, 71, 40);
            p.circle(150, 150, 250);

            // 主闪电
            p.stroke(255, 255, 255);
            p.strokeWeight(8);
            for (let i = 0; i < this.lightningPath.length - 1; i++) {
                const p1 = this.lightningPath[i];
                const p2 = this.lightningPath[i + 1];
                p.line(p1.x, p1.y, p2.x, p2.y);
            }

            p.stroke(253, 224, 71);
            p.strokeWeight(4);
            for (let i = 0; i < this.lightningPath.length - 1; i++) {
                const p1 = this.lightningPath[i];
                const p2 = this.lightningPath[i + 1];
                p.line(p1.x, p1.y, p2.x, p2.y);
            }

            // 闪电分支
            this.lightningBranches.forEach(branch => {
                p.stroke(253, 224, 71, 200);
                p.strokeWeight(2);
                for (let i = 0; i < branch.length - 1; i++) {
                    p.line(branch[i].x, branch[i].y, branch[i + 1].x, branch[i + 1].y);
                }
            });

            // 照亮整个场景
            p.fill(253, 224, 71, 40);
            p.noStroke();
            p.rect(0, 0, this.canvasWidth, this.canvasHeight);
        }

        // 绘制声波（更多层次）
        p.noFill();
        this.soundWaves.forEach(wave => {
            // 外层
            p.stroke(59, 130, 246, wave.alpha * 150);
            p.strokeWeight(4);
            p.circle(150, 150, wave.radius * 2);
            // 内层
            p.stroke(147, 197, 253, wave.alpha * 200);
            p.strokeWeight(2);
            p.circle(150, 150, wave.radius * 2 - 5);
        });

        // 光到达效果（更明显）
        if (this.lightReached && this.animationTime < this.distance / this.soundSpeed + 0.5) {
            // 光环
            p.fill(253, 224, 71, 200);
            p.noStroke();
            p.circle(observerX, observerY - 40, 20);
            p.fill(253, 224, 71, 100);
            p.circle(observerX, observerY - 40, 30);

            // 文字提示
            p.fill(253, 224, 71);
            p.textSize(14);
            p.textAlign(p.CENTER);
            p.text('👀 看到闪电！', observerX, observerY - 65);
        }

        // 声音到达效果（更震撼）
        if (this.soundReached) {
            // 声波冲击
            const shockAlpha = Math.max(0, 1 - (this.animationTime - this.distance / this.soundSpeed) * 2);
            p.noFill();
            p.stroke(239, 68, 68, shockAlpha * 200);
            p.strokeWeight(6);
            p.circle(observerX, observerY, 60);
            p.circle(observerX, observerY, 80);

            // 文字提示
            p.fill(239, 68, 68);
            p.noStroke();
            p.textSize(20);
            p.textAlign(p.CENTER);
            p.text('👂 听到雷声！', observerX, observerY - 70);
        }

        // 数据面板
        this.drawDataPanel(p);

        // 时间轴（更美观）
        this.drawTimeline(p);

        // 提示
        if (!this.isRunning) {
            p.fill(148, 163, 184, 200);
            p.noStroke();
            p.rect(this.canvasWidth / 2 - 120, this.canvasHeight / 2 - 30, 240, 60, 10);
            p.fill(255);
            p.textSize(18);
            p.textAlign(p.CENTER);
            p.text('⚡ 点击"播放"观察现象', this.canvasWidth / 2, this.canvasHeight / 2);
        }
    }

    drawDataPanel(p) {
        // 半透明背景
        p.fill(30, 41, 59, 200);
        p.noStroke();
        p.rect(10, 10, 240, 130, 10);

        // 数据
        p.fill(255);
        p.textSize(14);
        p.textAlign(p.LEFT);
        p.text(`📏 距离: ${this.distance} 米`, 20, 35);
        p.text(`💡 光速: ${(this.lightSpeed / 1000000).toFixed(0)} 万公里/秒`, 20, 55);
        p.text(`🔊 声速: ${this.soundSpeed} 米/秒`, 20, 75);

        const delay = this.distance / this.soundSpeed;
        p.text(`⏱️ 时间差: ${delay.toFixed(2)} 秒`, 20, 95);

        // 提示文字
        if (this.showLightning) {
            p.fill(253, 224, 71);
            p.textSize(16);
            p.text('⚡ 闪电出现！', 20, 115);
        } else if (!this.soundReached && this.animationTime > 1.5) {
            p.fill(148, 163, 184);
            p.textSize(16);
            p.text('⏳ 等待声音传来...', 20, 115);
        }

        // 进度条
        const totalTime = 1.5 + delay; // 闪电时间 + 声音传播时间
        const progress = Math.min(this.animationTime / totalTime, 1);
        p.stroke(100, 116, 139);
        p.strokeWeight(2);
        p.noFill();
        p.rect(20, 125, 210, 15, 5);
        p.noStroke();
        p.fill(59, 130, 246);
        p.rect(20, 125, 210 * progress, 15, 5);
    }

    drawTimeline(p) {
        const timelineY = 360;
        const timelineWidth = 600;
        const timelineX = 50;

        // 时间轴背景
        p.fill(30, 41, 59, 200);
        p.noStroke();
        p.rect(timelineX - 10, timelineY - 20, timelineWidth + 20, 60, 10);

        // 时间轴线
        p.stroke(100, 116, 139);
        p.strokeWeight(3);
        p.line(timelineX, timelineY, timelineX + timelineWidth, timelineY);

        const delay = this.distance / this.soundSpeed;
        const totalTime = 1.5 + delay; // 闪电持续1.5秒 + 声音传播时间

        // 闪电开始标记
        p.fill(253, 224, 71);
        p.noStroke();
        p.circle(timelineX, timelineY, 12);
        p.textSize(12);
        p.textAlign(p.CENTER);
        p.fill(253, 224, 71);
        p.text('⚡ 闪电开始', timelineX, timelineY + 25);
        p.fill(148, 163, 184);
        p.text('0.00s', timelineX, timelineY - 15);

        // 闪电结束标记
        const lightEndX = timelineX + (1.5 / totalTime) * timelineWidth;
        p.fill(251, 146, 60);
        p.noStroke();
        p.circle(lightEndX, timelineY, 10);
        p.fill(251, 146, 60);
        p.text('闪电结束', lightEndX, timelineY + 25);
        p.fill(148, 163, 184);
        p.text('1.50s', lightEndX, timelineY - 15);

        // 声音到达标记
        const soundX = timelineX + ((1.5 + delay) / totalTime) * timelineWidth;
        p.fill(59, 130, 246);
        p.noStroke();
        p.circle(soundX, timelineY, 12);
        p.fill(59, 130, 246);
        p.text('👂 听到雷声', soundX, timelineY + 25);
        p.fill(148, 163, 184);
        p.text(`${(1.5 + delay).toFixed(2)}s`, soundX, timelineY - 15);

        // 当前时间指示器
        if (this.isRunning && this.animationTime <= totalTime) {
            const currentX = timelineX + Math.min(this.animationTime / totalTime, 1) * timelineWidth;
            p.fill(34, 197, 94);
            p.noStroke();
            p.circle(currentX, timelineY, 10);
            // 指示线
            p.stroke(34, 197, 94);
            p.strokeWeight(2);
            p.line(currentX, timelineY - 10, currentX, timelineY + 10);
        }
    }

    setDistance(value) {
        this.distance = parseFloat(value);
        this.reset();
    }

    reset() {
        this.animationTime = 0;
        this.lightningTime = 0;
        this.lightReached = false;
        this.soundReached = false;
        this.soundWaves = [];
        this.lightWave = null;
        this.showLightning = false;
        this.generateLightning();
        this.isRunning = false;
    }

    togglePause() {
        this.isRunning = !this.isRunning;
        return this.isRunning;
    }

    setSpeed(multiplier) {
        this.speedMultiplier = multiplier;
    }

    getControls() {
        return [
            {
                type: 'slider',
                label: '观察者距离',
                id: 'distance',
                min: 100,
                max: 5000,
                step: 100,
                value: this.distance,
                unit: '米',
                onChange: (value) => this.setDistance(value)
            }
        ];
    }

    getKnowledge() {
        return '光速约为30万公里/秒，声速约为340米/秒。光速比声速快得多，所以我们总是先看到闪电，过一会儿才听到雷声。距离越远，时间差越大。';
    }

    getPresetQuestions() {
        return [
            '为什么先看到闪电再听到雷声？',
            '光速和声速差多少？',
            '怎么通过时间差估算距离？',
            '声音在水中传播更快吗？'
        ];
    }
}
