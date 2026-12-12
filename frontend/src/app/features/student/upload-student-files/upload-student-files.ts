import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { UploadFilesService } from './upload-student.service';
import { FileUploadModule } from 'primeng/fileupload';
import { GalleriaModule } from 'primeng/galleria';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { Student, StudentDocument } from '../../../core/models/Student';
import { Router } from '@angular/router';

/** Unified display item for the gallery — covers both legacy photos and new documents. */
export interface DisplayFile {
  url: string;
  name: string;
  isPdf: boolean;
  /** Used to identify the item in the gallery (for Galleria index tracking). */
  imageUrl: string | null; // null for PDFs (Galleria skips them in its own display)
}

@Component({
  selector: 'app-upload-student-files',
  standalone: true,
  imports: [CommonModule, ButtonModule, FileUploadModule, GalleriaModule, TagModule, TooltipModule],
  templateUrl: './upload-student-files.html',
  styleUrl: './upload-student-files.scss'
})
export class UploadStudentFiles implements OnInit {
  fileService = inject(UploadFilesService);
  router = inject(Router);

  student: WritableSignal<Student | null> = signal(null);

  /** All files combined for display — legacy photos + new documents. */
  displayFiles: WritableSignal<DisplayFile[]> = signal([]);

  /** Images-only subset — fed to p-galleria for the lightbox. */
  galleryImages: WritableSignal<string[]> = signal([]);

  responsiveOptions = [
    { breakpoint: '1400px', numVisible: 5 },
    { breakpoint: '1199px', numVisible: 4 },
    { breakpoint: '767px',  numVisible: 3 },
    { breakpoint: '575px',  numVisible: 1 },
  ];

  displayCustom = false;
  activeIndex = 0;

  ngOnInit(): void {
    this.fileService.getUploadedFiles().subscribe(res => {
      this.student.set(res);
      this.buildDisplayFiles(res);
    });
  }

  private buildDisplayFiles(res: Student): void {
    const files: DisplayFile[] = [];
    const imageUrls: string[] = [];

    // 1. Legacy image-only photos (photos[])
    for (const url of res.photos ?? []) {
      files.push({ url, name: 'Legacy Photo', isPdf: false, imageUrl: url });
      imageUrls.push(url);
    }

    // 2. Structured documents with metadata (documents[])
    for (const doc of res.documents ?? []) {
      const isPdf =
        doc.mimeType === 'application/pdf' ||
        doc.format?.toLowerCase() === 'pdf';

      files.push({
        url: doc.url,
        name: doc.originalName ?? 'Document',
        isPdf,
        imageUrl: isPdf ? null : doc.url,
      });

      if (!isPdf) {
        imageUrls.push(doc.url);
      }
    }

    this.displayFiles.set(files);
    this.galleryImages.set(imageUrls);
  }

  imageClick(imageUrl: string): void {
    const idx = this.galleryImages().indexOf(imageUrl);
    if (idx !== -1) {
      this.activeIndex = idx;
      this.displayCustom = true;
    }
  }

  openPdf(url: string): void {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  onUpload(event: any): void {
    const formData = new FormData();
    if (!event.files?.length) return;

    for (const file of event.files as File[]) {
      // All files go under the 'documents' field — Multer allows images + PDFs for it.
      formData.append('documents', file);
    }

    this.fileService.uploadDocs(formData).subscribe({
      next: () => this.router.navigate(['student/dashboard']),
      error: err => console.error('Error uploading files', err)
    });
  }
}
