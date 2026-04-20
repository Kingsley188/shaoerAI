// 溶解现象模拟
class DissolutionSimulation {
    constructor() {
        this.temperature = 25; // 温度（摄氏度）
        this.stirring = 0; // 搅拌强度 (0-1)
        this.isRunning = true;
        this.speedMultiplier = 1;

        // 粒子系统
        this.sugarParticles = [];
        this.waterParticles = [];
        this.dissolvedAmount = 0;

        // 浓度场（用于可视化）
        this.concentrationField = [];

        // 温度计动画
        this.thermometerHeight = 0;

        this.initParticles();
    }

    setup(p) {
        this.p = p;
        this.canvasWidth = 700;
        this.canvasHeight = 400;
        this.initConcentrationField();
    }

    initConcentrationField() {
        // 初始化浓度场网格
        const gridSize = 20;
        this.concentrationField = [];
        for (let x = 0; x < this.canvasWidth; x += gridSize) {
            for (let y = 100; y < 400; y += gridSize) {
                this.concentrationField.push({
                    x: x,
                    y: y,
                    concentration: 0,
                    size: gridSize
                });
            }
        }
    }

    initParticles() {
        this.sugarParticles = [];
        this.waterParticles = [];
        this.dissolvedAmount = 0;

        // 创建水分子背景（更多）
        for (let i = 0; i < 200; i++) {
            this.waterParticles.push({
                x: Math.random() * 600 + 50,
                y: Math.random() * 300 + 100,
                vx: 0,
                vy: 0,
                size: 4,
                angle: Math.random() * Math.PI * 2
            });
        }

        // 创建糖分子（聚集在顶部中央，更多）
        const centerX = 350;
        const centerY = 150;
        for (let i = 0; i < 200; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.random() * 50;
            this.sugarParticles.push({
                x: centerX + Math.cos(angle) * radius,
                y: centerY + Math.sin(angle) * radius,
                vx: 0,
                vy: 0,
                size: 6,
                dissolved: false,
                dissolveProgress: 0,
                angle: Math.random() * Math.PI * 2
            });
        }
    }

    update() {
        if (!this.isRunning) return;

        const dt = 0.016 * this.speedMultiplier;

        // 温度影响运动速度
        const tempFactor = 1 + (this.temperature - 25) / 50;

        // 温度计动画
        this.thermometerHeight = this.temperature;

        // 更新浓度场
        this.concentrationField.forEach(cell => {
            cell.concentration *= 0.95; // 衰减
        });

        // 更新糖分子
        this.sugarParticles.forEach(particle => {
            if (!particle.dissolved) {
                // 布朗运动（温度影响）
                const brownianForce = tempFactor * 0.8;
                particle.vx += (Math.random() - 0.5) * brownianForce;
                particle.vy += (Math.random() - 0.5) * brownianForce;

                // 搅拌影响（旋转运动）
                if (this.stirring > 0) {
                    const centerX = 350;
                    const centerY = 250;
                    const dx = particle.x - centerX;
                    const dy = particle.y - centerY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist > 0) {
                        const force = this.stirring * 3;
                        particle.vx += (-dy / dist) * force;
                        particle.vy += (dx / dist) * force;
                    }
                }

                // 重力
                particle.vy += 0.15;

                // 阻力
                particle.vx *= 0.96;
                particle.vy *= 0.96;

                // 更新位置
                particle.x += particle.vx;
                particle.y += particle.vy;

                // 旋转
                particle.angle += particle.vx * 0.1;

                // 边界碰撞（容器内）
                if (particle.x < 50 || particle.x > 650) {
                    particle.vx *= -0.6;
                    particle.x = Math.max(50, Math.min(650, particle.x));
                }
                if (particle.y < 100) {
                    particle.vy *= -0.6;
                    particle.y = 100;
                }
                if (particle.y > 400) {
                    particle.vy *= -0.6;
                    particle.y = 400;
                }

                // 溶解进度（与水分子接触，温度影响）
                particle.dissolveProgress += tempFactor * 0.002 * (1 + this.stirring);
                if (particle.dissolveProgress > 1) {
                    particle.dissolved = true;
                    this.dissolvedAmount++;
                }

                // 更新浓度场
                this.concentrationField.forEach(cell => {
                    const dx = particle.x - cell.x;
                    const dy = particle.y - cell.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 50) {
                        cell.concentration += particle.dissolveProgress * 0.1;
                    }
                });
            }
        });

        // 更新水分子（轻微运动）
        this.waterParticles.forEach(particle => {
            particle.x += (Math.random() - 0.5) * 0.8 * tempFactor;
            particle.y += (Math.random() - 0.5) * 0.8 * tempFactor;
            particle.angle += (Math.random() - 0.5) * 0.2;

            // 边界
            particle.x = Math.max(50, Math.min(650, particle.x));
            particle.y = Math.max(100, Math.min(400, particle.y));
        });
    }

    draw(p) {
        // 渐变背景
        for (let y = 0; y < this.canvasHeight; y += 5) {
            const alpha = p.map(y, 0, this.canvasHeight, 25, 45);
            p.fill(30, 41, 59, alpha);
            p.noStroke();
            p.rect(0, y, this.canvasWidth, 5);
        }

        // 绘制容器（玻璃杯效果）
        p.stroke(100, 116, 139);
        p.strokeWeight(4);
        p.noFill();
        p.rect(50, 100, 600, 300, 10);

        // 容器高光
        p.stroke(148, 163, 184, 100);
        p.strokeWeight(2);
        p.line(55, 105, 55, 395);

        // 绘制浓度场（热力图）
        p.noStroke();
        this.concentrationField.forEach(cell => {
            if (cell.concentration > 0) {
                const alpha = Math.min(cell.concentration * 100, 150);
                p.fill(251, 191, 36, alpha);
                p.rect(cell.x, cell.y, cell.size, cell.size);
            }
        });

        // 绘制水（渐变背景）
        p.noStroke();
        for (let y = 100; y < 400; y += 5) {
            const alpha = 40 + (y - 100) / 300 * 60;
            p.fill(59, 130, 246, alpha);
            p.rect(50, y, 600, 5);
        }

        // 水面波纹
        if (this.stirring > 0) {
            p.noFill();
            p.stroke(147, 197, 253, 100);
            p.strokeWeight(2);
            for (let i = 0; i < 3; i++) {
                const offset = Math.sin(Date.now() * 0.003 + i) * 10;
                p.bezier(
                    50, 100 + offset,
                    200, 100 - offset,
                    450, 100 + offset,
                    650, 100 - offset
                );
            }
        }

        // 绘制水分子（H2O形状）
        this.waterParticles.forEach(particle => {
            p.push();
            p.translate(particle.x, particle.y);
            p.rotate(particle.angle);

            // 氧原子（红色）
            p.fill(147, 197, 253, 120);
            p.noStroke();
            p.circle(0, 0, particle.size);

            // 氢原子（白色）
            p.fill(255, 255, 255, 100);
            p.circle(-particle.size * 0.6, -particle.size * 0.4, particle.size * 0.5);
            p.circle(particle.size * 0.6, -particle.size * 0.4, particle.size * 0.5);

            p.pop();
        });

        // 绘制糖分子
        this.sugarParticles.forEach(particle => {
            p.push();
            p.translate(particle.x, particle.y);
            p.rotate(particle.angle);

            if (!particle.dissolved) {
                // 未溶解的糖（六边形晶体）
                const alpha = 255 * (1 - particle.dissolveProgress);

                // 外层光晕
                p.fill(251, 191, 36, alpha * 0.3);
                p.noStroke();
                p.circle(0, 0, particle.size * 2);

                // 晶体
                p.fill(251, 191, 36, alpha);
                p.stroke(251, 146, 60, alpha);
                p.strokeWeight(1);
                p.beginShape();
                for (let i = 0; i < 6; i++) {
                    const angle = (Math.PI / 3) * i;
                    const x = Math.cos(angle) * particle.size;
                    const y = Math.sin(angle) * particle.size;
                    p.vertex(x, y);
                }
                p.endShape(p.CLOSE);

                // 溶解效果（边缘模糊）
                if (particle.dissolveProgress > 0.5) {
                    p.fill(253, 224, 71, alpha * 0.5);
                    p.noStroke();
                    p.circle(0, 0, particle.size * 1.5);
                }
            } else {
                // 已溶解（小点，分散）
                p.fill(253, 224, 71, 80);
                p.noStroke();
                p.circle(0, 0, particle.size * 0.4);
            }

            p.pop();
        });

        // 搅拌效果（旋涡）
        if (this.stirring > 0) {
            p.noFill();
            p.stroke(255, 255, 255, this.stirring * 150);
            p.strokeWeight(3);
            for (let r = 50; r < 250; r += 40) {
                p.push();
                p.translate(350, 250);
                p.rotate(Date.now() * 0.001 * this.stirring);
                p.arc(0, 0, r, r, 0, Math.PI * 1.5);
                p.pop();
            }

            // 搅拌棒
            p.stroke(100, 116, 139);
            p.strokeWeight(6);
            const stirX = 350 + Math.cos(Date.now() * 0.002) * 30;
            p.line(stirX, 80, stirX, 300);
        }

        // 温度计（右侧）
        this.drawThermometer(p);

        // 显示数据面板
        this.drawDataPanel(p);

        // 图例（底部）
        this.drawLegend(p);

        // 完成提示
        const dissolvePercent = (this.dissolvedAmount / this.sugarParticles.length * 100);
        if (dissolvePercent > 95) {
            p.fill(34, 197, 94, 200);
            p.noStroke();
            p.rect(this.canvasWidth / 2 - 100, 30, 200, 50, 10);
            p.fill(255);
            p.textSize(24);
            p.textAlign(p.CENTER);
            p.text('✓ 溶解完成！', this.canvasWidth / 2, 62);
        }

        // 开始提示
        if (dissolvePercent < 5) {
            p.fill(59, 130, 246, 150);
            p.noStroke();
            p.rect(this.canvasWidth / 2 - 120, 30, 240, 50, 10);
            p.fill(255);
            p.textSize(20);
            p.textAlign(p.CENTER);
            p.text('🧪 观察糖分子扩散', this.canvasWidth / 2, 62);
        }
    }

    drawThermometer(p) {
        const x = 670;
        const y = 150;
        const width = 20;
        const height = 200;

        // 温度计外壳
        p.fill(255, 255, 255, 50);
        p.stroke(100, 116, 139);
        p.strokeWeight(2);
        p.rect(x - width / 2, y, width, height, 10);

        // 温度计底部（球）
        p.fill(239, 68, 68);
        p.noStroke();
        p.circle(x, y + height + 15, 30);

        // 温度液体
        const liquidHeight = p.map(this.thermometerHeight, 0, 100, 0, height);
        p.fill(239, 68, 68);
        p.rect(x - width / 2 + 2, y + height - liquidHeight, width - 4, liquidHeight, 5);

        // 刻度
        p.stroke(148, 163, 184);
        p.strokeWeight(1);
        p.textSize(10);
        p.fill(148, 163, 184);
        p.textAlign(p.LEFT);
        for (let temp = 0; temp <= 100; temp += 25) {
            const tickY = y + height - p.map(temp, 0, 100, 0, height);
            p.line(x + width / 2, tickY, x + width / 2 + 5, tickY);
            p.text(`${temp}°`, x + width / 2 + 8, tickY + 3);
        }

        // 标签
        p.fill(255);
        p.textSize(12);
        p.textAlign(p.CENTER);
        p.text('温度', x, y - 10);
    }

    drawDataPanel(p) {
        // 半透明背景
        p.fill(30, 41, 59, 200);
        p.noStroke();
        p.rect(10, 10, 220, 110, 10);

        // 数据
        p.fill(255);
        p.textSize(14);
        p.textAlign(p.LEFT);
        p.text(`🌡️ 温度: ${this.temperature}°C`, 20, 35);
        p.text(`🌀 搅拌: ${(this.stirring * 100).toFixed(0)}%`, 20, 55);

        const dissolvePercent = (this.dissolvedAmount / this.sugarParticles.length * 100).toFixed(1);
        p.text(`📊 溶解: ${dissolvePercent}%`, 20, 75);

        // 进度条
        p.stroke(100, 116, 139);
        p.strokeWeight(2);
        p.noFill();
        p.rect(20, 85, 190, 20, 5);
        p.noStroke();
        p.fill(34, 197, 94);
        p.rect(20, 85, 190 * (this.dissolvedAmount / this.sugarParticles.length), 20, 5);
    }

    drawLegend(p) {
        const y = 420;
        p.textSize(12);
        p.textAlign(p.LEFT);

        // 糖分子
        p.fill(251, 191, 36);
        p.noStroke();
        p.beginShape();
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i;
            const x = 20 + Math.cos(angle) * 6;
            const py = y + Math.sin(angle) * 6;
            p.vertex(x, py);
        }
        p.endShape(p.CLOSE);
        p.fill(255);
        p.text('糖分子（晶体）', 35, y + 5);

        // 水分子
        p.fill(147, 197, 253);
        p.circle(150, y, 6);
        p.fill(255, 255, 255);
        p.circle(146, y - 3, 3);
        p.circle(154, y - 3, 3);
        p.fill(255);
        p.text('水分子（H₂O）', 165, y + 5);

        // 已溶解
        p.fill(253, 224, 71);
        p.circle(310, y, 4);
        p.fill(255);
        p.text('已溶解', 325, y + 5);
    }

    setTemperature(value) {
        this.temperature = parseFloat(value);
    }

    setStirring(value) {
        this.stirring = parseFloat(value);
    }

    reset() {
        this.initParticles();
        if (this.concentrationField.length > 0) {
            this.concentrationField.forEach(cell => {
                cell.concentration = 0;
            });
        }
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
                label: '温度',
                id: 'temperature',
                min: 0,
                max: 100,
                step: 5,
                value: this.temperature,
                unit: '°C',
                onChange: (value) => this.setTemperature(value)
            },
            {
                type: 'slider',
                label: '搅拌强度',
                id: 'stirring',
                min: 0,
                max: 1,
                step: 0.1,
                value: this.stirring,
                onChange: (value) => this.setStirring(value)
            }
        ];
    }

    getKnowledge() {
        return '糖溶解是糖分子在水中扩散的过程。温度越高，分子运动越快，溶解越快。搅拌可以加速糖分子与水分子的接触，也能加快溶解。这就是为什么热水比冷水更容易溶解糖。';
    }

    getPresetQuestions() {
        return [
            '糖为什么会"消失"在水里？',
            '为什么热水溶解糖更快？',
            '搅拌为什么能加快溶解？',
            '溶解后糖去哪了？'
        ];
    }
}
