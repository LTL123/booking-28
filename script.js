const AppID = "xDrp8csOH2UAsBJqrxwRP8wr-gzGzoHsz";
const AppKey = "CqgquaHmfmwNWoUCCDx3mDoE";
const serverURL = "https://xdrp8cso.lc-cn-n1-shared.com";

AV.init({
    appId: AppID,
    appKey: AppKey,
    serverURL: serverURL
});

class BookingSystem {
    constructor() {
        this.bookings = {};
        this.selectedSlot = null;
        this.currentDate = new Date().toISOString().split('T')[0];
        this.existingBooking = null;
        this.isLoading = false;
        this.init();
        this.generateTimeSlots(); // 初始生成时间块
    }

    async init() {
        this.setupEventListeners();
        this.setDefaultDate();
        await this.fetchBookings();
        this.generateTimeSlots();
        this.updateStats();
        this.addAnimations();
    }

    addAnimations() {
        // 添加滚动动画
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in');
                }
            });
        }, observerOptions);

        // 观察所有需要动画的元素
        document.querySelectorAll('.stat-item, .booking-form, .slots-section').forEach(el => {
            observer.observe(el);
        });
    }

    showLoading(show = true) {
        this.isLoading = show;
        const overlay = document.getElementById('loading-overlay');
        if (show) {
            overlay.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        } else {
            overlay.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    }

    async fetchBookings() {
        const query = new AV.Query('Booking');
        query.equalTo('date', this.currentDate);
        try {
            this.showLoading(true);
            const bookings = await query.find();
            this.bookings = {};
            bookings.forEach(booking => {
                const time = booking.get('time');
                const slotKey = `${this.currentDate}_${time}`;
                this.bookings[slotKey] = {
                    objectId: booking.id,
                    parentName: booking.get('parentName'),
                    childName: booking.get('childName')
                };
            });
            this.generateTimeSlots(); // 确保获取数据后重新生成时间块
        } catch (error) {
            console.error('Error fetching bookings:', error);
            this.showMessage('加载预约数据失败，请刷新页面重试。', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    setDefaultDate() {
        // 移除对date-selector的引用，因为该元素已被删除
    }

    setupEventListeners() {
        const checkBookingButton = document.getElementById('check-booking-button');
        const bookButton = document.getElementById('book-button');
        const cancelButton = document.getElementById('cancel-button');
        const bookingForm = document.getElementById('booking-form');

        // 表单提交事件
        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.checkBooking();
        });

        // 输入验证
        const parentNameInput = document.getElementById('parent-name');
        const childNameInput = document.getElementById('child-name');

        parentNameInput.addEventListener('input', () => this.validateInput(parentNameInput));
        childNameInput.addEventListener('input', () => this.validateInput(childNameInput));
        parentNameInput.addEventListener('blur', () => this.validateInput(parentNameInput));
        childNameInput.addEventListener('blur', () => this.validateInput(childNameInput));

        // 按钮事件
        bookButton.addEventListener('click', () => this.bookSelectedSlot());
        cancelButton.addEventListener('click', () => this.cancelSelectedSlot());

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                e.preventDefault();
                this.checkBooking();
            }
        });
    }

    validateInput(input) {
        const feedback = input.parentElement.querySelector('.input-feedback');
        const value = input.value.trim();
        
        if (input.id === 'child-name') {
            if (value && value.length < 2) {
                this.showInputError(input, '学生姓名至少需要2个字符');
                return false;
            } else {
                this.showInputSuccess(input);
                return true;
            }
        }
        
        return true;
    }

    showInputError(input, message) {
        const feedback = input.parentElement.querySelector('.input-feedback');
        input.classList.add('error');
        feedback.textContent = message;
        feedback.className = 'input-feedback error';
    }

    showInputSuccess(input) {
        const feedback = input.parentElement.querySelector('.input-feedback');
        input.classList.remove('error');
        feedback.textContent = '✓';
        feedback.className = 'input-feedback success';
    }

    async checkBooking() {
        const childName = document.getElementById('child-name').value.trim();
        
        // 验证输入
        if (!childName) {
            this.showMessage("请填写学生姓名。", 'error');
            return;
        }

        try {
            this.showLoading(true);
            
            const query = new AV.Query('Booking');
            query.equalTo('childName', childName);
            query.equalTo('date', this.currentDate);
            const bookings = await query.find();
            const booking = bookings[0];

            const slotsSection = document.querySelector('.slots-section');
            const bookingActions = document.getElementById('booking-actions');
            
            // 添加动画效果
            slotsSection.style.display = 'block';
            bookingActions.style.display = 'flex';
            
            setTimeout(() => {
                slotsSection.classList.add('slide-in');
                bookingActions.classList.add('slide-in');
            }, 300);

            if (booking) {
                this.existingBooking = {
                    objectId: booking.id,
                    parentName: booking.get('parentName'),
                    childName: booking.get('childName'),
                    time: booking.get('time')
                };
                const slotKey = `${this.currentDate}_${this.existingBooking.time}`;
                this.selectedSlot = slotKey;

                const selectedBlock = document.querySelector(`.slot-block[data-key="${slotKey}"]`);
                if (selectedBlock) {
                    selectedBlock.classList.add('selected');
                }

                document.getElementById('book-button').style.display = 'none';
                document.getElementById('cancel-button').style.display = 'inline-flex';
                this.showMessage(`已找到学生 ${childName} 的预约，时段为 ${this.existingBooking.time}. Found your booking:  ${this.existingBooking.time} `, 'success');
            } else {
                this.existingBooking = null;
                document.getElementById('book-button').style.display = 'inline-flex';
                document.getElementById('cancel-button').style.display = 'none';
                this.showMessage(`学生 ${childName} 尚未预约，请选择一个可用的时间段。`, 'success');
            }
        } catch (error) {
            console.error('Error checking booking:', error);
            this.showMessage('查询预约状态失败，请重试。', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    generateTimeSlots() {
        const container = document.getElementById('slots-container');
        container.innerHTML = ''; // 清空旧的时间段

        const startHour = 8;
        const startMinute = 20;
        const endHour = 16;
        const endMinute = 20;

        const slotDuration = 20; // minutes
        const gap = 5; // minutes
        const totalSlotTime = slotDuration + gap;

        const lunchStartHour = 12;
        const lunchStartMinute = 10;
        const lunchEndHour = 12;
        const lunchEndMinute = 40;

        const lunchStartTotalMinutes = lunchStartHour * 60 + lunchStartMinute;
        const lunchEndTotalMinutes = lunchEndHour * 60 + lunchEndMinute;

        let currentTotalMinutes = startHour * 60 + startMinute;
        const endTotalMinutes = endHour * 60 + endMinute;

        while (currentTotalMinutes <= endTotalMinutes) {
            const slotStartTotalMinutes = currentTotalMinutes;
            const slotEndTotalMinutes = slotStartTotalMinutes + slotDuration;

            // Check for lunch break overlap
            if (slotEndTotalMinutes > lunchStartTotalMinutes && slotStartTotalMinutes < lunchEndTotalMinutes) {
                // This slot overlaps with the lunch break, so skip it.
            } else {
                const startSlotHour = Math.floor(slotStartTotalMinutes / 60);
                const startSlotMinute = slotStartTotalMinutes % 60;
                const startTimeString = `${startSlotHour.toString().padStart(2, '0')}:${startSlotMinute.toString().padStart(2, '0')}`;

                const endSlotHour = Math.floor(slotEndTotalMinutes / 60);
                const endSlotMinute = slotEndTotalMinutes % 60;
                const endTimeString = `${endSlotHour.toString().padStart(2, '0')}:${endSlotMinute.toString().padStart(2, '0')}`;
                
                const displayTime = `${startTimeString} - ${endTimeString}`;
                const slotKey = `${this.currentDate}_${startTimeString}`;
                const booking = this.bookings[slotKey];

                const slotBlock = this.createSlotBlock(displayTime, booking, slotKey);
                container.appendChild(slotBlock);
            }

            // Move to the start of the next slot
            currentTotalMinutes += totalSlotTime;
        }

        this.updateStats();
    }

    createSlotBlock(timeString, booking, slotKey) {
        const block = document.createElement('div');
        block.classList.add('slot-block');
        block.dataset.key = slotKey;
        block.textContent = timeString;

        if (booking) {
            block.classList.add('booked');
            block.title = `已预约：${booking.parentName}`;
        } else {
            block.classList.add('available');
            block.addEventListener('click', () => this.handleSlotSelection(block));
        }

        return block;
    }

    handleSlotSelection(selectedBlock) {
        // 清除之前选中的状态
        const allBlocks = document.querySelectorAll('.slot-block');
        allBlocks.forEach(block => block.classList.remove('selected'));

        // 设置新选中的状态
        selectedBlock.classList.add('selected');
        this.selectedSlot = selectedBlock.dataset.key;

        if (this.existingBooking) {
            this.showMessage('您可以取消或重新预约您的时段。', 'info');
        } else {
            this.showMessage(`已选择 ${selectedBlock.textContent}，请点击“预约”按钮确认。`, 'success');
        }
    }

    async bookSelectedSlot() {
        const parentName = document.getElementById('parent-name').value.trim();
        const childName = document.getElementById('child-name').value.trim();

        if (!parentName) {
            this.showMessage("请填写家长姓名。", 'error');
            return;
        }

        if (!this.selectedSlot) {
            this.showMessage('请先选择一个时间段。', 'error');
            return;
        }

        const existingBooking = this.bookings[this.selectedSlot];

        if (existingBooking) {
            this.showMessage('此时间段已被预约，请选择其他时段。', 'error');
            return;
        }

        const [date, time] = this.selectedSlot.split('_');

        const Booking = AV.Object.extend('Booking');
        const booking = new Booking();
        booking.set('date', date);
        booking.set('time', time);
        booking.set('parentName', parentName);
        booking.set('childName', childName);

        try {
            this.showLoading(true);
            await booking.save();
            
            // 成功动画
            this.showSuccessAnimation();
            
            this.clearForm();
            await this.fetchBookings();
            this.generateTimeSlots();
            this.showMessage(`成功预约 ${time} 时段！`, 'success');
            this.selectedSlot = null;
            
            // 隐藏相关区域
            setTimeout(() => {
                document.querySelector('.slots-section').style.display = 'none';
                document.getElementById('booking-actions').style.display = 'none';
            }, 2000);
            
        } catch (error) {
            console.error('Error booking slot:', error);
            this.showMessage('预约失败，请重试。', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    showSuccessAnimation() {
        const button = document.getElementById('book-button');
        button.innerHTML = '<i class="fas fa-check"></i><span>预约成功！</span>';
        button.style.background = 'linear-gradient(135deg, var(--success-color), var(--secondary-dark))';
        
        setTimeout(() => {
            button.innerHTML = '<i class="fas fa-calendar-plus"></i><span>预约选中时段</span>';
            button.style.background = 'linear-gradient(135deg, var(--primary-color), var(--primary-dark))';
        }, 2000);
    }

    async cancelSelectedSlot() {
        if (!this.existingBooking) {
            this.showMessage('没有可取消的预约。', 'error');
            return;
        }

        if (confirm('确定要取消这个预约吗？')) {
            await this.cancelBooking(this.existingBooking.objectId);
        }
    }

    async cancelBooking(bookingId, isRebooking = false) {
        try {
            this.showLoading(true);
            const booking = AV.Object.createWithoutData('Booking', bookingId);
            await booking.destroy();
            await this.fetchBookings();
            this.generateTimeSlots();
            
            if (!isRebooking) {
                this.showMessage('预约已成功取消，您现在可以预约新的时段。', 'success');
                this.selectedSlot = null;
                this.existingBooking = null;
                document.getElementById('book-button').style.display = 'inline-flex';
                document.getElementById('cancel-button').style.display = 'none';
            }
        } catch (error) {
            console.error('Error cancelling booking:', error);
            this.showMessage('取消预约失败，请重试。', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async changeDate(newDate) {
        this.currentDate = newDate;
        this.selectedSlot = null;
        this.existingBooking = null;
        
        // 隐藏相关区域
        document.querySelector('.slots-section').style.display = 'none';
        document.getElementById('booking-actions').style.display = 'none';
        
        await this.fetchBookings();
        this.generateTimeSlots();
        this.clearForm();
        
        this.showMessage(`已切换到 ${newDate} 的预约状态。`, 'success');
    }

    clearForm() {
        document.getElementById('parent-name').value = '';
        document.getElementById('child-name').value = '';
        
        // 清除验证状态
        const inputs = document.querySelectorAll('.form-input');
        inputs.forEach(input => {
            input.classList.remove('error');
            const feedback = input.parentElement.querySelector('.input-feedback');
            feedback.textContent = '';
            feedback.className = 'input-feedback';
        });
    }

    showMessage(text, type) {
        const messageDiv = document.getElementById('status-message');
        messageDiv.textContent = text;
        messageDiv.className = `status-message ${type}`;
        messageDiv.style.display = 'block';

        // 添加动画
        messageDiv.classList.add('slide-in');

        // 自动隐藏消息
        setTimeout(() => {
            messageDiv.classList.remove('slide-in');
            messageDiv.style.display = 'none';
        }, 5000);
    }

    updateStats() {
        const timeSlots = document.querySelectorAll('.slot-block');
        const totalSlots = timeSlots.length;
        
        // 只统计当前日期的预约数量
        const bookedSlots = Object.keys(this.bookings).filter(
            key => key.startsWith(this.currentDate)
        ).length;
        
        const availableSlots = totalSlots - bookedSlots;

        // 添加数字动画
        this.animateNumber('total-slots', totalSlots);
        this.animateNumber('available-slots', availableSlots);
    }

    animateNumber(elementId, targetValue) {
        const element = document.getElementById(elementId);
        const currentValue = parseInt(element.textContent) || 0;
        const increment = (targetValue - currentValue) / 20;
        let current = currentValue;

        const timer = setInterval(() => {
            current += increment;
            if ((increment > 0 && current >= targetValue) || (increment < 0 && current <= targetValue)) {
                element.textContent = targetValue;
                clearInterval(timer);
            } else {
                element.textContent = Math.round(current);
            }
        }, 50);
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    new BookingSystem();
    
    // 添加页面加载动画
    document.body.classList.add('loaded');
});