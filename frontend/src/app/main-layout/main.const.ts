
//simple users sidebar data
import { MenuItem } from 'primeng/api';

export interface RoleMenuItem extends MenuItem {
  roles?: string[];
  showWhenLoggedIn?: boolean;
  public?: boolean;
  items?: RoleMenuItem[]
}

export const dashboardLabels: Record<string, string> = {
  eDashboard: 'Editor Dashboard',
  tDashboard: 'Teacher Dashboard',
  sDashboard: 'Student Dashboard'
};

export const sidebarMenuItems: RoleMenuItem[] = [
  {
    id: 'home',
    label: 'Home',
    icon: 'pi pi-home',
    routerLink: '/home',                              // was '/' — matched every URL as a prefix
    routerLinkActiveOptions: { exact: true },         // only activate on the exact /home route
    visible: false,
    public: true,
    showWhenLoggedIn: true,
    roles: []
  },


  // Admin menu
  {
    id: 'aDashboard',
    label: 'Dashboard',
    icon: 'pi pi-microsoft',
    routerLink: '/admin/dashboard',
    visible: false,
    public: false,
    showWhenLoggedIn: true,
    roles: ['admin'],
  },
  
  // Editor menu
  {
    id: 'eDashboard',
    label: 'Dashboard',
    icon: 'pi pi-microsoft',
    routerLink: '/editor/dashboard',
    visible: false,
    public:false,
    showWhenLoggedIn: true,
    roles: ['admin', 'editor'],
  },
  // Teacher menu
  {
    id: 'tDashboard',
    label: 'Dashboard',
    icon: 'pi pi-microsoft',
    routerLink: '/teacher/dashboard',
    visible: false,
    public: false,
    showWhenLoggedIn: true,
    roles: ['admin', 'teacher'],
  },

  // Students Dashboard
  {
    id: 'sDashboard',
    label: 'Dashboard',
    icon: 'pi pi-microsoft',
    routerLink: '/student/dashboard',
    visible: false,
    public: false,
    showWhenLoggedIn: true,
    roles: ['admin', 'student'],
  },

  {
    id: 'users',
    label: 'Users',
    icon: 'pi pi-users',
    roles: ['admin'],
    visible: false,
    public: false,
    showWhenLoggedIn: true,
    items: [
      { id: 'create-user', label: 'Create', icon: 'pi pi-user-plus', routerLink: '/admin/user-add-edit',visible:false, public:false, showWhenLoggedIn: true, roles: ['admin'] },
      { id: 'list-users', label: 'List', icon: 'pi pi-list', routerLink: '/admin/user-list', visible:false, public:false, showWhenLoggedIn: true, roles: ['admin'] }
    ]    
  },
  
  {
    id: 'students',
    label: 'Students',
    icon: 'pi pi-graduation-cap',
    visible: false,
    public: false,
    showWhenLoggedIn: true,
    roles: ['admin', 'editor', 'teacher'],
    items: [
      { id: 'create-student', label: 'Create', icon: 'pi pi-plus', routerLink: '/common/student-add-edit', visible:false, public:false, showWhenLoggedIn: true, roles: ['admin', 'editor', 'teacher'] },
      { id: 'list-students', label: 'List', icon: 'pi pi-list', routerLink: '/common/student-list', visible:false, public:false, showWhenLoggedIn: true, roles: ['admin', 'editor', 'teacher'] },
      { id: 'new-registered', label: 'New Registered', icon: 'pi pi-folder', routerLink: '/common/student-new-register-list', visible:false, public:false, showWhenLoggedIn: true, roles: ['admin', 'editor', 'teacher'] },
    ]
  },
  
  {
    id: 'uploadFiles',
    label: 'Upload Files',
    icon: 'pi pi-file',
    routerLink: '/student/upload-files',
    visible: false,
    public: false,
    showWhenLoggedIn: true,
    roles: ['student', 'admin'],
  },
  {
    id: 'viewDocuments',
    label: 'View Documents',
    icon: 'pi pi-folder-open',
    routerLink: '/student/view-documents',
    visible: false,
    public: false,
    showWhenLoggedIn: true,
    roles: ['student', 'admin'],
  },

    //Typing

  {
    id: 'typingLab',
    label: 'Typing Lab',
    icon: 'pi pi-key',
    routerLink: '/typing-lab',
    visible: false,
    public: false,
    showWhenLoggedIn: true,
    roles: ['admin', 'editor', 'teacher', 'student']
  },
  
  {
    id: 'about',
    label: 'About',
    icon: 'pi pi-info-circle',
    routerLink: '/about',
    visible: false,
    public: true,
    showWhenLoggedIn: true,
    roles: []
  },
  {
    id: 'contact',
    label: 'Contact',
    icon: 'pi pi-envelope',
    routerLink: '/contact',
    visible: false,
    public: true,
    showWhenLoggedIn: true,
    roles: []
  },
  {
    id: 'login',
    label: 'Login',
    icon: 'pi pi-sign-in',
    routerLink: '/login',
    queryParams: { mode: 'login' },
    routerLinkActiveOptions: { exact: true },         // /login?mode=login only
    visible: false,
    public: true,
    showWhenLoggedIn: false,
    roles: []
  },
  {
    id: 'register',
    label: 'Register',
    icon: 'pi pi-user-plus',
    routerLink: '/login',
    queryParams: { mode: 'register' },
    routerLinkActiveOptions: { exact: true },         // /login?mode=register only
    visible: false,
    public: true,
    showWhenLoggedIn: false,
    roles: []
  },
  {
    id: 'logout', 
    label: 'Logout',
    icon: 'pi pi-sign-out',
    visible: false,
    public: false,
    showWhenLoggedIn: true,
    roles: []
  }
  
];

export const speedDialItems: MenuItem[] = [
    { id: 'setting', label: 'Settings', icon: 'pi pi-cog', visible: false },
    { id: 'logout', label: 'Logout', icon: 'pi pi-sign-out', visible: false },
    { id: 'light', label: 'Light', icon: 'pi pi-sun', visible: true },
    { id: 'dark', label: 'Dark', icon: 'pi pi-moon', visible: true },
];
