import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints';

interface Category {
  id: number;
  category_name: string;
}

interface Brand {
  id: number;
  brand_name: string;
}

@Component({
  selector: 'app-add-product',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-product.component.html',
  styleUrls: ['./add-product.component.css']
})
export class AddProductComponent implements OnInit, OnDestroy {

  private readonly productUrl = API_ENDPOINTS.PRODUCTS;
  private readonly categoriesUrl = API_ENDPOINTS.CATEGORIES;
  private readonly brandsUrl = API_ENDPOINTS.BRANDS;


  categories: Category[] = [];
  brands: Brand[] = [];

  categoriesLoading = false;
  brandsLoading = false;
  loading = false;

  categoriesError = '';
  brandsError = '';
  errorMessage = '';
  successMessage = '';

  selectedImage: File | null = null;
  imagePreview: string | null = null;

  productForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient
  ) {
    this.productForm = this.fb.group({
      category_id: ['', Validators.required],
      brand_id: [''],
      product_name: ['', [
        Validators.required,
        Validators.minLength(2)
      ]],
      sku: ['', Validators.required],
      description: [''],
      short_description: [''],
      price: [
        null,
        [Validators.required, Validators.min(0.01)]
      ],
      sale_price: [null, Validators.min(0)],
      stock: [0, [
        Validators.required,
        Validators.min(0)
      ]],
      product_type: ['garment', Validators.required],
      attributes: [''],
      is_featured: [false],
      low_stock_threshold: [5, [
        Validators.required,
        Validators.min(0)
      ]]
    });
  }

  ngOnInit(): void {
    this.loadCategories();
    this.loadBrands();
  }

  get f() {
    return this.productForm.controls;
  }

  private extractList<T>(response: any, key: string): T[] {
    if (Array.isArray(response)) {
      return response;
    }

    if (Array.isArray(response?.data)) {
      return response.data;
    }

    if (Array.isArray(response?.data?.[key])) {
      return response.data[key];
    }

    if (Array.isArray(response?.[key])) {
      return response[key];
    }

    if (Array.isArray(response?.data?.data)) {
      return response.data.data;
    }

    return [];
  }

  loadCategories(): void {
    this.categoriesLoading = true;
    this.categoriesError = '';

    this.http.get<any>(this.categoriesUrl).subscribe({
      next: (response) => {
        this.categories = this.extractList<Category>(
          response,
          'categories'
        );

        this.categoriesLoading = false;

        if (!this.categories.length) {
          this.categoriesError =
            'No categories found. Please add categories first.';
        }
      },
      error: (err) => {
        this.categoriesLoading = false;
        this.categoriesError =
          err.error?.message || 'Unable to load categories.';

        console.error('Categories API error:', err);
      }
    });
  }

  loadBrands(): void {
    this.brandsLoading = true;
    this.brandsError = '';

    this.http.get<any>(this.brandsUrl).subscribe({
      next: (response) => {
        this.brands = this.extractList<Brand>(
          response,
          'brands'
        );

        this.brandsLoading = false;

        if (!this.brands.length) {
          this.brandsError =
            'No brands found. You can continue without a brand.';
        }
      },
      error: (err) => {
        this.brandsLoading = false;
        this.brandsError =
          err.error?.message || 'Unable to load brands.';

        console.error('Brands API error:', err);
      }
    });
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    this.errorMessage = '';
    this.successMessage = '';

    if (!file) {
      return;
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {
      this.errorMessage = 'Select a JPG, PNG or WEBP image.';
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.errorMessage = 'Image size must not exceed 5 MB.';
      input.value = '';
      return;
    }

    this.clearPreview();

    this.selectedImage = file;
    this.imagePreview = URL.createObjectURL(file);
  }

  clearPreview(): void {
    if (this.imagePreview) {
      URL.revokeObjectURL(this.imagePreview);
    }

    this.imagePreview = null;
    this.selectedImage = null;

    const fileInput = document.getElementById(
      'productImage'
    ) as HTMLInputElement | null;

    if (fileInput) {
      fileInput.value = '';
    }
  }

  private getValidationMessages(err: any): string[] {
    const errors = err?.error?.errors;

    if (Array.isArray(errors)) {
      return errors.map((item: any) => {
        const field =
          item.path ||
          item.param ||
          item.field ||
          '';

        const message =
          item.msg ||
          item.message ||
          'Invalid value';

        return field ? `${field}: ${message}` : message;
      });
    }

    if (errors && typeof errors === 'object') {
      return Object.entries(errors).map(
        ([field, message]) => `${field}: ${String(message)}`
      );
    }

    return [];
  }

  submitProduct(): void {
    if (this.loading) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.productForm.markAllAsTouched();

    if (this.productForm.invalid) {
      this.errorMessage =
        'Please fill in all required fields correctly.';
      return;
    }

    if (!this.selectedImage) {
      this.errorMessage = 'Please select a product image.';
      return;
    }

    const value = this.productForm.getRawValue();

    const productName = String(
      value.product_name ?? ''
    ).trim();

    const sku = String(value.sku ?? '').trim();
    const categoryId = Number(value.category_id);
    const price = Number(value.price);
    const stock = Number(value.stock);
    const threshold = Number(value.low_stock_threshold);

    const brandId =
      value.brand_id !== null &&
      String(value.brand_id).trim() !== ''
        ? Number(value.brand_id)
        : null;

    const salePrice =
      value.sale_price !== null &&
      String(value.sale_price).trim() !== ''
        ? Number(value.sale_price)
        : null;

    if (productName.length < 2) {
      this.errorMessage =
        'Product name must contain at least 2 characters.';
      return;
    }

    if (!sku) {
      this.errorMessage = 'Please enter the product SKU.';
      return;
    }

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      this.errorMessage = 'Please select a valid category.';
      return;
    }

    if (!Number.isFinite(price) || price < 0.01) {
      this.errorMessage = 'Please enter a valid price.';
      return;
    }

    if (brandId !== null &&
        (!Number.isInteger(brandId) || brandId <= 0)) {
      this.errorMessage = 'Please select a valid brand.';
      return;
    }

    if (salePrice !== null &&
        (!Number.isFinite(salePrice) || salePrice < 0)) {
      this.errorMessage = 'Please enter a valid sale price.';
      return;
    }

    if (salePrice !== null && salePrice > price) {
      this.errorMessage =
        'Sale price cannot exceed the regular price.';
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      this.errorMessage =
        'Stock must be a non-negative integer.';
      return;
    }

    if (!Number.isInteger(threshold) || threshold < 0) {
      this.errorMessage =
        'Low-stock threshold must be a non-negative integer.';
      return;
    }

    const formData = new FormData();

    formData.append('category_id', String(categoryId));
    formData.append('product_name', productName);
    formData.append('sku', sku);
    formData.append('price', String(price));
    formData.append('stock', String(stock));
    formData.append(
      'product_type',
      String(value.product_type || 'garment')
    );
    formData.append(
      'is_featured',
      String(Boolean(value.is_featured))
    );
    formData.append(
      'low_stock_threshold',
      String(threshold)
    );

    if (brandId !== null) {
      formData.append('brand_id', String(brandId));
    }

    if (salePrice !== null) {
      formData.append('sale_price', String(salePrice));
    }

    const description = String(
      value.description ?? ''
    ).trim();

    const shortDescription = String(
      value.short_description ?? ''
    ).trim();

    const attributes = String(
      value.attributes ?? ''
    ).trim();

    if (description) {
      formData.append('description', description);
    }

    if (shortDescription) {
      formData.append(
        'short_description',
        shortDescription
      );
    }

    if (attributes) {
      try {
        JSON.parse(attributes);
      } catch {
        this.errorMessage =
          'Attributes must contain valid JSON, for example {"color":"Red","size":"M"}.';
        return;
      }

      formData.append('attributes', attributes);
    }

    // This field name must match upload.single('thumbnail')
    // in your Express backend.
    formData.append('thumbnail', this.selectedImage);

    this.loading = true;

    this.http.post<any>(
      this.productUrl,
      formData
    ).subscribe({
      next: (response) => {
        this.successMessage =
          response?.message ||
          'Product created successfully!';

        this.resetFormAfterSuccess();
        this.loading = false;
      },

      error: (err) => {
        const messages = this.getValidationMessages(err);
        this.errorMessage = messages.length
          ? messages.join(' | ')
          : err.error?.message ||
            'Failed to create product. Check the backend API and validation rules.';
        this.loading = false;
      }
    });
  }

  private resetFormAfterSuccess(): void {
    this.productForm.reset({
      category_id: '',
      brand_id: '',
      product_name: '',
      sku: '',
      description: '',
      short_description: '',
      price: null,
      sale_price: null,
      stock: 0,
      product_type: 'garment',
      attributes: '',
      is_featured: false,
      low_stock_threshold: 5
    });

    this.clearPreview();
  }

  resetForm(): void {
    if (this.loading) {
      return;
    }

    this.productForm.reset({
      category_id: '',
      brand_id: '',
      product_name: '',
      sku: '',
      description: '',
      short_description: '',
      price: null,
      sale_price: null,
      stock: 0,
      product_type: 'garment',
      attributes: '',
      is_featured: false,
      low_stock_threshold: 5
    });

    this.clearPreview();
    this.errorMessage = '';
    this.successMessage = '';
  }

  ngOnDestroy(): void {
    this.clearPreview();
  }
}
