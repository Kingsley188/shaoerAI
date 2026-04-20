// 摩擦力模拟
class FrictionSimulation {
    constructor() {
        this.friction = 0.3; // 摩擦系数
        this.initialVelocity = 15; // 初速度 (m/s)
        this.velocity = this.initialVelocity;
        this.position = 0;
        this.time = 0;
        this.g = 9.8; // 重力加速度
        this.isRunning = true;
        this.speedMultiplier = 1;

        // 角色状态
        this.runner = {
            x: 100,
            y: 0,
            size: 50,
            rotation: 0
        };

        // 对比角色（无摩擦力）
        this.ghostRunner = {
            x: 100,
            y: 0,
            size: 50,
            velocity: this.initialVelocity
        };

        // 地面类型
        this.surfaces = {
            ice: { friction: 0.05, color: '#A5F3FC', name: '冰面', texture: '❄️' },
            wood: { friction: 0.3, color: '#D97706', name: '木地板', texture: '🪵' },
            rubber: { friction: 0.7, color: '#1F2937', name: '橡胶跑道', texture: '🏃' }
        };
        this.currentSurface = 'wood';

        // 粒子效果（摩擦产生的热量）
        this.particles = [];

        // 运动轨迹
        this.trail = [];

        // 速度计表盘
        this.speedometerAngle = 0;
    }

    setup(p) {
        this.p = p;
        this.canvasWidth = 700;
        this.canvasHeight = 400;
    }

    update() {
        if (!this.isRunning) return;

        const dt = 0.016 * this.speedMultiplier; // 约60fps

        // 如果已经停止，不再更新
        if (this.velocity === 0 && this.time > 0) {
            return;
        }

        this.time += dt;

        // 物理计算：v = v0 - μgt
        const deceleration = this.friction * this.g;
        this.velocity = Math.max(0, this.initialVelocity - deceleration * this.time);

        // 位置更新：s = v0*t - 0.5*μ*g*t²
        this.position = this.initialVelocity * this.time - 0.5 * deceleration * this.time * this.time;

        // 更新角色位置（映射到画布坐标）
        this.runner.x = 100 + this.position * 10; // 缩放因子

        // 只有在运动时才旋转
        if (this.velocity > 0) {
            this.runner.rotation += this.velocity * 0.1;
        }

        // 更新对比角色（无摩擦力，匀速运动）
        this.ghostRunner.x = 100 + this.ghostRunner.velocity * this.time * 10;

        // 记录运动轨迹（只在运动时）
        if (this.velocity > 0 && this.time % 0.1 < dt) {
            this.trail.push({
                x: this.runner.x + this.runner.size / 2,
                y: this.runner.y + this.runner.size / 2,
                alpha: 1.0
            });
            if (this.trail.length > 30) {
                this.trail.shift();
            }
        }

        // 更新轨迹透明度
        this.trail.forEach((point, index) => {
            point.alpha = index / this.trail.length;
        });

        // 摩擦热量粒子（只在运动时）
        if (this.velocity > 0 && Math.random() < this.friction * 2) {
            this.particles.push({
                x: this.runner.x + this.runner.size / 2,
                y: this.runner.y + this.runner.size,
                vx: (Math.random() - 0.5) * 3,
                vy: -Math.random() * 3 - 1,
                life: 1.0,
                size: Math.random() * 6 + 3
            });
        }

        // 更新粒子
        this.particles = this.particles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.15; // 重力
            p.vx *= 0.98; // 空气阻力
            p.life -= 0.015;
            return p.life > 0;
        });

        // 速度计动画
        this.speedometerAngle = (this.velocity / this.initialVelocity) * Math.PI;

        // 边界检查
        if (this.runner.x > this.canvasWidth - this.runner.size) {
            this.runner.x = this.canvasWidth - this.runner.size;
            this.velocity = 0;
        }
        if (this.ghostRunner.x > this.canvasWidth - this.runner.size) {
            this.ghostRunner.x = this.canvasWidth - this.runner.size;
        }
    }

    draw(p) {
        // 渐变背景
        for (let y = 0; y < this.canvasHeight; y += 5) {
            const alpha = p.map(y, 0, this.canvasHeight, 20, 40);
            p.fill(30, 41, 59, alpha);
            p.noStroke();
            p.rect(0, y, this.canvasWidth, 5);
        }

        // 绘制地面
        const surface = this.surfaces[this.currentSurface];

        // 地面渐变
        for (let y = 300; y < 400; y += 2) {
            const brightness = p.map(y, 300, 400, 1, 0.6);
            const col = p.color(surface.color);
            p.fill(p.red(col) * brightness, p.green(col) * brightness, p.blue(col) * brightness);
            p.noStroke();
            p.rect(0, y, this.canvasWidth, 2);
        }

        // 地面纹理（更明显）
        p.stroke(255, 255, 255, 50);
        p.strokeWeight(2);
        for (let i = 0; i < this.canvasWidth; i += 30) {
            p.line(i, 300, i + 10, 400);
        }

        // 绘制运动轨迹
        p.noFill();
        this.trail.forEach((point, index) => {
            p.stroke(59, 130, 246, point.alpha * 150);
            p.strokeWeight(3);
            if (index > 0) {
                p.line(this.trail[index - 1].x, this.trail[index - 1].y, point.x, point.y);
            }
        });

        // 绘制对比角色（幽灵，无摩擦力）
        this.ghostRunner.y = 300 - this.ghostRunner.size;
        p.fill(148, 163, 184, 80);
        p.noStroke();
        p.circle(this.ghostRunner.x + this.ghostRunner.size / 2, this.ghostRunner.y + this.ghostRunner.size / 2, this.ghostRunner.size);
        p.textSize(10);
        p.fill(148, 163, 184);
        p.textAlign(p.CENTER);
        p.text('无摩擦', this.ghostRunner.x + this.ghostRunner.size / 2, this.ghostRunner.y - 10);

        // 绘制粒子（摩擦热量）- 更炫酷
        p.noStroke();
        this.particles.forEach(particle => {
            // 外层光晕
            p.fill(251, 146, 60, particle.life * 50);
            p.circle(particle.x, particle.y, particle.size * 2);
            // 内层核心
            p.fill(251, 146, 60, particle.life * 255);
            p.circle(particle.x, particle.y, particle.size);
        });

        // 绘制主角色
        this.runner.y = 300 - this.runner.size;

        // 阴影
        p.fill(0, 0, 0, 50);
        p.ellipse(this.runner.x + this.runner.size / 2, 300, this.runner.size * 0.8, this.runner.size * 0.3);

        // 身体（带旋转效果）
        p.push();
        p.translate(this.runner.x + this.runner.size / 2, this.runner.y + this.runner.size / 2);
        if (this.velocity > 0) {
            p.rotate(Math.sin(this.time * 10) * 0.1);
        }

        // 身体
        p.fill(59, 130, 246);
        p.rect(-this.runner.size / 2, -this.runner.size / 2, this.runner.size, this.runner.size * 0.7, 5);

        // 头部
        p.fill(251, 191, 36);
        p.circle(0, -this.runner.size / 2 - 15, this.runner.size * 0.6);

        // 眼睛
        p.fill(0);
        p.circle(-8, -this.runner.size / 2 - 15, 5);
        p.circle(8, -this.runner.size / 2 - 15, 5);

        p.pop();

        // 腿部动画（更流畅）
        if (this.velocity > 0) {
            const legAngle = Math.sin(this.time * 15) * 0.5;
            p.stroke(59, 130, 246);
            p.strokeWeight(6);
            p.strokeCap(p.ROUND);
            p.line(
                this.runner.x + this.runner.size / 2 - 10,
                this.runner.y + this.runner.size * 0.7,
                this.runner.x + this.runner.size / 2 - 10 + Math.sin(legAngle) * 20,
                this.runner.y + this.runner.size * 0.7 + 25
            );
            p.line(
                this.runner.x + this.runner.size / 2 + 10,
                this.runner.y + this.runner.size * 0.7,
                this.runner.x + this.runner.size / 2 + 10 - Math.sin(legAngle) * 20,
                this.runner.y + this.runner.size * 0.7 + 25
            );
        }

        // 绘制速度矢量（更明显）
        if (this.velocity > 0) {
            const arrowLength = this.velocity * 12;
            const arrowX = this.runner.x + this.runner.size / 2;
            const arrowY = this.runner.y - 40;

            // 箭头光晕
            p.stroke(34, 197, 94, 100);
            p.strokeWeight(8);
            p.line(arrowX, arrowY, arrowX + arrowLength, arrowY);

            // 箭头主体
            p.stroke(34, 197, 94);
            p.strokeWeight(4);
            p.line(arrowX, arrowY, arrowX + arrowLength, arrowY);

            // 箭头头部
            p.fill(34, 197, 94);
            p.noStroke();
            p.triangle(
                arrowX + arrowLength, arrowY,
                arrowX + arrowLength - 12, arrowY - 6,
                arrowX + arrowLength - 12, arrowY + 6
            );

            // 速度标签
            p.textSize(12);
            p.fill(34, 197, 94);
            p.textAlign(p.CENTER);
            p.text(`${this.velocity.toFixed(1)} m/s`, arrowX + arrowLength / 2, arrowY - 10);
        }

        // 速度计表盘（右上角）
        this.drawSpeedometer(p);

        // 显示数据面板（左上角，更美观）
        this.drawDataPanel(p, surface);

        // 停止提示（更醒目）
        if (this.velocity === 0 && this.time > 0) {
            p.fill(239, 68, 68, 200);
            p.noStroke();
            p.rect(this.canvasWidth / 2 - 80, 180, 160, 50, 10);
            p.fill(255);
            p.textSize(24);
            p.textAlign(p.CENTER);
            p.text('🛑 已停止', this.canvasWidth / 2, 210);
        }

        // 开始提示
        if (this.time < 0.5) {
            p.fill(34, 197, 94, 200);
            p.noStroke();
            p.rect(this.canvasWidth / 2 - 80, 180, 160, 50, 10);
            p.fill(255);
            p.textSize(24);
            p.textAlign(p.CENTER);
            p.text('🏃 开始！', this.canvasWidth / 2, 210);
        }
    }

    drawSpeedometer(p) {
        const centerX = this.canvasWidth - 80;
        const centerY = 80;
        const radius = 50;

        // 表盘背景
        p.fill(30, 41, 59, 200);
        p.stroke(100, 116, 139);
        p.strokeWeight(2);
        p.circle(centerX, centerY, radius * 2);

        // 刻度
        p.stroke(148, 163, 184);
        p.strokeWeight(2);
        for (let i = 0; i <= 10; i++) {
            const angle = p.map(i, 0, 10, 0, Math.PI);
            const x1 = centerX + Math.cos(angle - Math.PI) * (radius - 10);
            const y1 = centerY + Math.sin(angle - Math.PI) * (radius - 10);
            const x2 = centerX + Math.cos(angle - Math.PI) * (radius - 5);
            const y2 = centerY + Math.sin(angle - Math.PI) * (radius - 5);
            p.line(x1, y1, x2, y2);
        }

        // 指针
        const needleAngle = this.speedometerAngle - Math.PI;
        p.stroke(239, 68, 68);
        p.strokeWeight(4);
        p.line(
            centerX,
            centerY,
            centerX + Math.cos(needleAngle) * (radius - 15),
            centerY + Math.sin(needleAngle) * (radius - 15)
        );

        // 中心点
        p.fill(239, 68, 68);
        p.noStroke();
        p.circle(centerX, centerY, 10);

        // 标签
        p.fill(255);
        p.textSize(10);
        p.textAlign(p.CENTER);
        p.text('速度', centerX, centerY + radius + 15);
    }

    drawDataPanel(p, surface) {
        // 半透明背景
        p.fill(30, 41, 59, 200);
        p.noStroke();
        p.rect(10, 10, 220, 120, 10);

        // 数据
        p.fill(255);
        p.textSize(14);
        p.textAlign(p.LEFT);
        p.text(`⚡ 速度: ${this.velocity.toFixed(2)} m/s`, 20, 35);
        p.text(`📏 位移: ${this.position.toFixed(2)} m`, 20, 55);
        p.text(`🔥 摩擦系数: ${this.friction.toFixed(2)}`, 20, 75);
        p.text(`${surface.texture} 地面: ${surface.name}`, 20, 95);
        p.text(`⏱️ 时间: ${this.time.toFixed(2)} s`, 20, 115);
    }

    setFriction(value) {
        this.friction = parseFloat(value);
        this.reset();
    }

    setSurface(surfaceType) {
        this.currentSurface = surfaceType;
        this.friction = this.surfaces[surfaceType].friction;
        this.reset();
    }

    reset() {
        this.velocity = this.initialVelocity;
        this.position = 0;
        this.time = 0;
        this.runner.x = 100;
        this.runner.rotation = 0;
        this.ghostRunner.x = 100;
        this.particles = [];
        this.trail = [];
        this.isRunning = true;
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
                label: '摩擦系数',
                id: 'friction',
                min: 0.05,
                max: 1.0,
                step: 0.05,
                value: this.friction,
                onChange: (value) => this.setFriction(value)
            },
            {
                type: 'select',
                label: '地面类型',
                id: 'surface',
                options: [
                    { value: 'ice', label: '冰面 (μ=0.05)' },
                    { value: 'wood', label: '木地板 (μ=0.3)' },
                    { value: 'rubber', label: '橡胶跑道 (μ=0.7)' }
                ],
                value: this.currentSurface,
                onChange: (value) => this.setSurface(value)
            }
        ];
    }

    getKnowledge() {
        return '摩擦力是阻碍物体相对运动的力。摩擦系数越大，物体减速越快。运动鞋的橡胶鞋底摩擦系数大，所以不容易滑倒。冰面摩擦系数小，所以很滑。';
    }

    getPresetQuestions() {
        return [
            '为什么运动鞋不容易滑？',
            '摩擦力越大越好吗？',
            '冰面上为什么容易滑倒？',
            '摩擦力有什么用？'
        ];
    }
}
