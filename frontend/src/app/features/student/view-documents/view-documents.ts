import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
  WritableSignal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { ViewDocumentsService } from './view-documents.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

// ── Document model ────────────────────────────────────────────────────────────
export interface DocumentItem {
  index: number;           // 1-based sequential number
  url: string;             // Cloudinary URL (original)
  name: string;            // derived label, e.g. "Document 1"
  type: DocType;           // image | pdf | other
  thumbnailUrl: string;    // same URL — Cloudinary serves the image directly
}

export type DocType = 'image' | 'pdf' | 'other';

type FilterType = 'all' | DocType;

// ── Helpers ───────────────────────────────────────────────────────────────────

function detectType(mimeType?: string, format?: string): DocType {
  if (mimeType?.startsWith('image/')) return 'image';

  if (
    mimeType === 'application/pdf' ||
    format?.toLowerCase() === 'pdf'
  ) { return 'pdf';}
  return 'other';
}


@Component({
  selector: 'app-view-documents',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    IconFieldModule,
    InputIconModule,
    SelectModule,
    TagModule,
    TooltipModule,
    SkeletonModule,
  ],
  templateUrl: './view-documents.html',
  styleUrl: './view-documents.scss',
})
export class ViewDocuments implements OnInit {
  private service = inject(ViewDocumentsService);
  private sanitizer = inject(DomSanitizer);
  router = inject(Router);

  // ── State ──────────────────────────────────────────────────────────────────
  loading: WritableSignal<boolean> = signal(true);
  error: WritableSignal<string | null> = signal(null);
  allDocs: WritableSignal<DocumentItem[]> = signal([]);
  studentName: WritableSignal<string> = signal('');
  rollNo: WritableSignal<string> = signal('');

  // ── Search & filter ────────────────────────────────────────────────────────
  searchTerm: WritableSignal<string> = signal('');
  activeFilter: WritableSignal<FilterType> = signal('all');

  filterOptions: { label: string; value: FilterType }[] = [
    { label: 'All Documents', value: 'all' },
    { label: 'Images',        value: 'image' },
    { label: 'PDFs',          value: 'pdf' },
    { label: 'Other',         value: 'other' },
  ];

  // ── Preview dialog ─────────────────────────────────────────────────────────
  previewVisible = false;
  previewDoc: DocumentItem | null = null;

  // ── Computed filtered list ────────────────────────────────────────────────
  filteredDocs = computed(() => {
    const term   = this.searchTerm().toLowerCase().trim();
    const filter = this.activeFilter();
    return this.allDocs().filter(doc => {
      const matchesType   = filter === 'all' || doc.type === filter;
      const matchesSearch = !term || doc.name.toLowerCase().includes(term);
      return matchesType && matchesSearch;
    });
  });

  // ── Stats ─────────────────────────────────────────────────────────────────
  totalCount  = computed(() => this.allDocs().length);
  imageCount  = computed(() => this.allDocs().filter(d => d.type === 'image').length);
  pdfCount    = computed(() => this.allDocs().filter(d => d.type === 'pdf').length);
  otherCount  = computed(() => this.allDocs().filter(d => d.type === 'other').length);

  // ── Skeleton array for loading state ──────────────────────────────────────
  skeletons = Array(6).fill(null);

  ngOnInit(): void {
    this.service.getStudentRecord().subscribe({
      next: (res) => {
        this.studentName.set(res?.user?.name ?? '');
        this.rollNo.set(res?.rollNo ?? '');

        // photos support previous stored photos logic in DB 
        // we can remove it later because now photos & docs will store in documents.
        const photos: string[] = res?.photos ?? [];
        const uploadedDocuments = res?.documents ?? [];

        // Keep support for previously uploaded photos.
        const legacyDocs: DocumentItem[] = photos.map((url, i) => ({
          index: i + 1,
          url,
          name: `Legacy Document ${i + 1}`,
          type: 'image',
          thumbnailUrl: url,
        }));

        // Read newly uploaded images and PDFs.
        const newDocs: DocumentItem[] = uploadedDocuments.map(
          (doc: any, i: number) => {
            const type = detectType(doc.mimeType, doc.format);

            return {
              index: legacyDocs.length + i + 1,
              url: doc.url,
              name: doc.originalName || `Document ${i + 1}`,
              type,
              thumbnailUrl: type === 'image' ? doc.url : ''
            };
          }
        );

        this.allDocs.set([...legacyDocs, ...newDocs]);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load your documents. Please try again.');
        this.loading.set(false);
      },
    });
  }

  // ── Actions ────────────────────────────────────────────────────────────────
  openPreview(doc: DocumentItem): void {
    this.previewDoc = doc;
    this.previewVisible = true;
  }

  closePreview(): void {
    this.previewVisible = false;
    this.previewDoc = null;
  }

  downloadDoc(doc: DocumentItem): void {
    const anchor = document.createElement('a');
    anchor.href = doc.url;
    anchor.download = doc.name;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }

  getPdfPreviewUrl(doc: DocumentItem): SafeResourceUrl | null {
    if (doc.type !== 'pdf') return null;

    try {
      const url = new URL(doc.url);

      // Only trust Cloudinary-hosted documents.
      if (url.protocol !== 'https:' || !url.hostname.endsWith('cloudinary.com')) return null;

      return this.sanitizer.bypassSecurityTrustResourceUrl(doc.url);
    } catch {
      return null;
    }
  }

  setFilter(value: FilterType): void {
    this.activeFilter.set(value);
  }

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
  }

  getTypeSeverity(type: DocType): 'success' | 'info' | 'secondary' {
    if (type === 'image') return 'success';
    if (type === 'pdf')   return 'info';
    return 'secondary';
  }

  getTypeLabel(type: DocType): string {
    if (type === 'image') return 'Image';
    if (type === 'pdf')   return 'PDF';
    return 'File';
  }

  getTypeIcon(type: DocType): string {
    if (type === 'image') return 'pi pi-image';
    if (type === 'pdf')   return 'pi pi-file-pdf';
    return 'pi pi-file';
  }
}
