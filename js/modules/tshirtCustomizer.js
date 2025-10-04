import Utils from './utils';

class TShirtCustomizer {
    constructor(options = {}) {
        this.elements = {
            tshirtForm: options.formElement || document.getElementById('tshirtForm'),
            tshirtColor: options.colorInput || document.getElementById('tshirtColor'),
            colorCode: options.colorCodeElement || document.getElementById('colorCode'),
            designDetails: options.designDetails || document.getElementById('designDetails'),
            frontImage: options.frontImageInput || document.getElementById('frontImage'),
            backImage: options.backImageInput || document.getElementById('backImage'),
            frontPreview: options.frontPreview || document.getElementById('frontPreview'),
            backPreview: options.backPreview || document.getElementById('backPreview'),
            sizeOptions: options.sizeOptions || document.querySelectorAll('.size-option'),
            styleOptions: options.styleOptions || document.querySelectorAll('input[name="style"]'),
            seasonOptions: options.seasonOptions || document.querySelectorAll('input[name="season"]'),
            addToCartBtn: options.addToCartBtn || document.getElementById('addToCartBtn')
        };

        this.state = {
            selectedSize: null,
            selectedStyle: null,
            selectedSeason: null,
            frontImageData: null,
            backImageData: null
        };

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateTshirtColor();
    }

    setupEventListeners() {
        // Color picker
        if (this.elements.tshirtColor) {
            this.elements.tshirtColor.addEventListener('input', () => this.updateTshirtColor());
        }

        // Size selection
        if (this.elements.sizeOptions.length) {
            this.elements.sizeOptions.forEach(option => {
                option.addEventListener('click', () => this.selectSize(option));
            });
        }

        // Image upload
        if (this.elements.frontImage) {
            this.elements.frontImage.addEventListener('change', (e) => this.handleImageUpload(e, 'front'));
        }

        if (this.elements.backImage) {
            this.elements.backImage.addEventListener('change', (e) => this.handleImageUpload(e, 'back'));
        }

        // Form submission
        if (this.elements.tshirtForm) {
            this.elements.tshirtForm.addEventListener('submit', (e) => this.handleSubmit(e));
        }
    }

    updateTshirtColor() {
        if (!this.elements.tshirtColor || !this.elements.colorCode) return;
        
        const color = this.elements.tshirtColor.value;
        this.elements.colorCode.textContent = color.toUpperCase();
        
        // Update preview if available
        if (this.elements.frontPreview) {
            this.elements.frontPreview.style.backgroundColor = color;
        }
        
        if (this.elements.backPreview) {
            this.elements.backPreview.style.backgroundColor = color;
        }
    }

    selectSize(element) {
        if (!element) return;

        // Remove selected class from all size options
        this.elements.sizeOptions.forEach(opt => {
            opt.classList.remove('selected');
        });

        // Add selected class to clicked option
        element.classList.add('selected');
        this.state.selectedSize = element.dataset.size;
    }

    async handleImageUpload(event, type) {
        const file = event.target.files[0];
        if (!file) return;

        try {
            const compressedImage = await this.compressImage(file);
            const previewElement = type === 'front' ? this.elements.frontPreview : this.elements.backPreview;
            
            if (previewElement) {
                previewElement.src = compressedImage;
                previewElement.style.display = 'block';
            }

            // Store the image data in state
            if (type === 'front') {
                this.state.frontImageData = compressedImage;
            } else {
                this.state.backImageData = compressedImage;
            }
        } catch (error) {
            console.error('Error processing image:', error);
            Utils.showToast('حدث خطأ في معالجة الصورة', 'error');
        }
    }

    async compressImage(file, maxWidth = 800, maxHeight = 800, quality = 0.7) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                const img = new Image();
                
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;

                    // Calculate new dimensions
                    if (width > height) {
                        if (width > maxWidth) {
                            height *= maxWidth / width;
                            width = maxWidth;
                        }
                    } else {
                        if (height > maxHeight) {
                            width *= maxHeight / height;
                            height = maxHeight;
                        }
                    }

                    // Set canvas dimensions
                    canvas.width = width;
                    canvas.height = height;

                    // Draw image on canvas
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    // Convert to base64 with quality
                    const compressedImage = canvas.toDataURL('image/jpeg', quality);
                    resolve(compressedImage);
                };

                img.onerror = () => {
                    reject(new Error('فشل تحميل الصورة'));
                };

                img.src = e.target.result;
            };

            reader.onerror = () => {
                reject(new Error('فشل قراءة الملف'));
            };

            reader.readAsDataURL(file);
        });
    }

    validateForm() {
        if (!this.state.selectedSize) {
            Utils.showToast('الرجاء اختيار مقاس التيشرت', 'error');
            return false;
        }

        if (!this.state.frontImageData) {
            Utils.showToast('الرجاء رفع صورة أمامية للتيشرت', 'error');
            return false;
        }

        const designDetails = this.elements.designDetails?.value.trim();
        if (!designDetails) {
            Utils.showToast('الرجاء إدخال تفاصيل التصميم', 'error');
            return false;
        }

        return true;
    }

    async handleSubmit(event) {
        event.preventDefault();

        if (!this.validateForm()) {
            return;
        }

        try {
            // Disable button and show loading state
            const originalButtonText = this.elements.addToCartBtn.innerHTML;
            this.elements.addToCartBtn.disabled = true;
            this.elements.addToCartBtn.innerHTML = 'جاري الإضافة إلى السلة...';

            // Create order data
            const orderData = {
                id: `custom-${Date.now()}`,
                type: 'custom',
                color: this.elements.tshirtColor.value,
                size: this.state.selectedSize,
                style: document.querySelector('input[name="style"]:checked')?.value || 'slim',
                season: document.querySelector('input[name="season"]:checked')?.value || 'summer',
                designDetails: this.elements.designDetails.value.trim(),
                frontImage: this.state.frontImageData,
                backImage: this.state.backImageData,
                price: 199, // Default price
                quantity: 1,
                timestamp: new Date().toISOString(),
                title: `تيشرت مخصص - ${this.state.selectedSize}`
            };

            // Here you would typically add the item to the cart
            // For now, we'll just show a success message
            Utils.showToast('تمت إضافة المنتج إلى السلة بنجاح', 'success');

            // Reset form
            this.resetForm();

            // Redirect to cart page after a short delay
            setTimeout(() => {
                window.location.href = 'personaldata.html';
            }, 1500);

        } catch (error) {
            console.error('Error adding to cart:', error);
            Utils.showToast('حدث خطأ أثناء إضافة المنتج إلى السلة', 'error');
        } finally {
            // Re-enable button
            if (this.elements.addToCartBtn) {
                this.elements.addToCartBtn.disabled = false;
                this.elements.addToCartBtn.innerHTML = 'إضافة إلى السلة';
            }
        }
    }

    resetForm() {
        // Reset form fields
        if (this.elements.tshirtForm) {
            this.elements.tshirtForm.reset();
        }

        // Reset previews
        if (this.elements.frontPreview) {
            this.elements.frontPreview.src = '';
            this.elements.frontPreview.style.display = 'none';
        }

        if (this.elements.backPreview) {
            this.elements.backPreview.src = '';
            this.elements.backPreview.style.display = 'none';
        }

        // Reset size selection
        this.elements.sizeOptions.forEach(opt => {
            opt.classList.remove('selected');
        });

        // Reset state
        this.state = {
            selectedSize: null,
            selectedStyle: null,
            selectedSeason: null,
            frontImageData: null,
            backImageData: null
        };
    }
}

// Create and export a singleton instance
export const tshirtCustomizer = new TShirtCustomizer();

export default TShirtCustomizer;
