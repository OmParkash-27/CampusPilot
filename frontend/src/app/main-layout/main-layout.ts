import {
  Component, Signal, computed, effect, signal,
  OnDestroy, inject, ViewChild, TemplateRef,
} from '@angular/core';
import { DrawerModule } from 'primeng/drawer';
import { MenubarModule } from 'primeng/menubar';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import {
  NavigationCancel, NavigationEnd, NavigationError,
  NavigationStart, Router, RouterLink, RouterModule, RouterOutlet,
} from '@angular/router';
import { RoleMenuItem } from './main.const';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MainLayoutService } from './main-layout.service';
import { ChipModule } from 'primeng/chip';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';
import { SpeedDialModule } from 'primeng/speeddial';
import { MenuItem } from 'primeng/api';
import { LoadingService } from '../core/services/loading/loading-service';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ChangePassword } from '../shared/component/change-password/change-password';
import { TableModule } from 'primeng/table';
import { PopoverModule } from 'primeng/popover';
import { DialogFooter } from '../shared/component/dialog-footer/dialog-footer';
import { DialogHeader } from '../shared/component/dialog-header/dialog-header';
import { AuthService } from '../core/services/auth/auth.service';
import { DeviceManagement } from '../shared/component/device-management/device-management';
import { Breadcrumb } from '../shared/component/breadcrumb/breadcrumb';

// Sidebar resize constants
const SIDEBAR_MIN = 65;
const SIDEBAR_MAX = 300;
const SIDEBAR_DEFAULT = 250;
/** Below this px value the sidebar is considered "collapsed" (icons only). */
const COLLAPSE_THRESHOLD = 110;
const STORAGE_KEY = 'sidebarWidth';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule, FormsModule, PopoverModule, SpeedDialModule, RouterOutlet,
    MenubarModule, DrawerModule, ButtonModule, RouterModule, ConfirmDialogModule,
    ChipModule, ToggleSwitchModule, TableModule, Breadcrumb, RouterLink,
  ],
  templateUrl: './main-layout.html',
  styleUrls: ['./main-layout.scss'],
  providers: [DialogService],
})
export class MainLayout implements OnDestroy {
  // Existing signals
  drawerVisible = signal(false);
  user = computed(() => this.mainLayoutService.user());
  itemsSignal!: Signal<RoleMenuItem[]>;
  speedDialOpen = false;
  speedDial: Signal<MenuItem[]>;
  @ViewChild('op') popover!: any;
  @ViewChild('dialogHeader') dialogHeader!: TemplateRef<any>;
  @ViewChild('dialogFooter') dialogFooter!: TemplateRef<any>;
  ref: DynamicDialogRef | null = null;
  private dialogService = inject(DialogService);

  // ─ Sidebar resize state 
  sidebarWidth = signal<number>(
    Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN,
      parseInt(localStorage.getItem(STORAGE_KEY) ?? String(SIDEBAR_DEFAULT), 10),
    )),
  );

  // True when narrow enough to show icons only.
  isCollapsed = computed(() => this.sidebarWidth() < COLLAPSE_THRESHOLD);

  /**
   * Menu items for the sidebar.
   * When collapsed: label is hidden, tooltip added so the icon still conveys meaning.
   * When expanded: items passed through unchanged.
   */
  sidebarItems = computed((): RoleMenuItem[] => {
    if (!this.isCollapsed()) return this.itemsSignal();
    return this.itemsSignal().map(item => {
      const { label, ...rest } = item;
      return {
        ...rest,
        // No label key at all — prevents "undefined" string in the DOM
        // PrimeNG Menubar reads tooltipOptions.tooltipLabel for the tooltip text
        tooltipOptions: {
          tooltipLabel: label ?? '',
          tooltipPosition: 'right',
          showDelay: 150,
        },
        items: item.items?.map(sub => {
          const { label: subLabel, ...subRest } = sub;
          return {
            ...subRest,
            tooltipOptions: {
              tooltipLabel: subLabel ?? '',
              tooltipPosition: 'right',
              showDelay: 150,
            },
          };
        }),
      };
    });
  });

  // Suppress CSS transition while dragging for snappy feedback.
  animateSidebar = signal(false);

  // ─ Drag state 
  private isDragging = false;
  private dragStartX = 0;
  private dragStartWidth = 0;

  private readonly onMouseMove = (e: MouseEvent) => this.handleDragMove(e);
  private readonly onMouseUp = () => this.handleDragEnd();

  constructor(
    private mainLayoutService: MainLayoutService,
    private router: Router,
    private authService: AuthService,
    private loadingService: LoadingService,
  ) {
    this.itemsSignal = this.mainLayoutService.getMenu();

    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        this.closeDrawer();
        this.loadingService.show();
      }
      if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        this.loadingService.hide();
      }
    });

    this.speedDial = this.mainLayoutService.getSpeedDialContent();
    this.showChangePassDialogEffect();
  }

  // ── Drag-to-resize 
  onDragStart(event: MouseEvent): void {
    this.isDragging = true;
    this.dragStartX = event.clientX;
    this.dragStartWidth = this.sidebarWidth();
    this.animateSidebar.set(false);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('mouseup', this.onMouseUp);
    event.preventDefault();
  }

  private handleDragMove(event: MouseEvent): void {
    if (!this.isDragging) return;
    const delta = event.clientX - this.dragStartX;
    const clamped = Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, this.dragStartWidth + delta));
    this.sidebarWidth.set(clamped);
  }

  private handleDragEnd(): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.animateSidebar.set(true);

    // Snap to minimum when dropped close to it
    const w = this.sidebarWidth();
    const snapped = w < COLLAPSE_THRESHOLD ? SIDEBAR_MIN : w;
    this.sidebarWidth.set(snapped);
    localStorage.setItem(STORAGE_KEY, String(snapped));

    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('mouseup', this.onMouseUp);
  }

  // Toggle collapse / expand with a smooth animation.
  toggleSidebar(): void {
    this.animateSidebar.set(true);
    if (this.isCollapsed()) {
      const w = Math.max(SIDEBAR_DEFAULT,
        parseInt(localStorage.getItem(STORAGE_KEY) ?? String(SIDEBAR_DEFAULT), 10));
      const restored = w < COLLAPSE_THRESHOLD ? SIDEBAR_DEFAULT : w;
      this.sidebarWidth.set(restored);
      localStorage.setItem(STORAGE_KEY, String(restored));
    } else {
      this.sidebarWidth.set(SIDEBAR_MIN);
      localStorage.setItem(STORAGE_KEY, String(SIDEBAR_MIN));
    }
  }

  ngOnDestroy(): void {
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('mouseup', this.onMouseUp);
  }

  showChangePassDialogEffect() {
    effect(() => {
      if (this.mainLayoutService.showChangePassDialogSignal()) {
        this.show();
        this.mainLayoutService.showChangePassDialogSignal.set(false);
      }
    });
  }

  get isMobile() { return this.mainLayoutService.isMobile; }

  toggleDrawer()    { this.drawerVisible.update(v => !v); }
  closeDrawer()     { if (this.isMobile()) this.drawerVisible.set(false); }
  toggleSpeedDial() { this.speedDialOpen = !this.speedDialOpen; }
  showPopOver() { this.popover.toggle(event); }
  logOut() { this.mainLayoutService.logout(); this.popover.hide(); }

  show() {
    this.ref = this.dialogService.open(ChangePassword, {
      header: 'change',
      modal: true,
      width: '40vw',
      styleClass: 'custom-dialog',
      contentStyle: { padding: '0', overflow: 'hidden' },
      breakpoints: { '960px': '70vw', '640px': '95vw' },
      data: {
        header: {
          title: 'Change Password',
          icon: 'pi pi-lock',
          user: this.mainLayoutService.user(),
        },
        footer: {
          buttons: [
            {
              label: 'Cancel',
              icon: 'pi pi-times',
              styleClass: 'p-button-text',
              action: (ref: any) => ref.close(null),
            },
            { label: 'Update', icon: 'pi pi-check', type: 'submit' },
          ],
        },
      },
      templates: { header: DialogHeader, footer: DialogFooter },
    });
    this.ref?.onClose.subscribe((data: any) => {
      if (data?.success) {
        this.authService.logout().subscribe(() => {
          this.authService.current_user.set(null);
          this.router.navigate(['/']);
        });
      }
    });
  }

  openDevices() {
    this.ref = this.dialogService.open(DeviceManagement, {
      modal: true,
      width: '56vw',
      styleClass: 'custom-dialog',
      contentStyle: { padding: '10px 24px' },
      breakpoints: { '960px': '70vw', '640px': '90vw' },
      data: {
        header: { title: 'Logged Devices', icon: 'pi pi-desktop', user: this.user() },
        footer: {
          buttons: [
            {
              label: 'Close',
              icon: 'pi pi-times',
              styleClass: 'p-button-text',
              action: (ref: any) => ref.close(null),
            },
            {
              label: 'Logout All',
              icon: 'pi pi-sign-out',
              styleClass: 'p-button-danger',
              type: 'logout-all',
            },
          ],
        },
      },
      templates: { header: DialogHeader, footer: DialogFooter },
    });
    this.popover.hide();
  }
}
