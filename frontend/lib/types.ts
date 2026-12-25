export type UserStatus = 'active' | 'inactive' | 'blocked';

export type ClientTab = 'dashboard' | 'kyc' | 'mitc' | 'messages' | 'profile';

export type User = {
  id: number;
  secure_id?: string;
  uuid: string;
  name: string;
  email: string;
  phone: string | null;
  password?: string | null;
  status: UserStatus;
  sos?: string;
  profile_image: string | null;
  has_kyc?: boolean;
  kyc_status?: KycVerificationStatus | null;
  kyc?: KycProfile | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export type SortBy = 'id' | 'name' | 'email' | 'phone' | 'status' | 'created_at';
export type SortDir = 'asc' | 'desc';

export type CrudPermission = {
  create?: boolean;
  edit?: boolean;
  delete?: boolean;
  show?: boolean;
};

export type AdminPermissions = {
  dashboard?: { show?: boolean } | CrudPermission;
  kyc?: CrudPermission;
  users?: CrudPermission;
  assign_services?: CrudPermission;
  mitc?: CrudPermission;
  services?: CrudPermission;
  service_categories?: CrudPermission;
  service_pricings?: CrudPermission;
  website_content?: CrudPermission;
  content_types?: CrudPermission;
  locations?: CrudPermission;
  projects?: CrudPermission;
  about_sections?: CrudPermission;
  blogs?: CrudPermission;
  legal?: CrudPermission;
  invoices?: CrudPermission;
  inquiries?: { show?: boolean; delete?: boolean };
  send_messages?: { create?: boolean };
  api_documentation?: { show?: boolean };
  [key: string]: any;
};

export type Admin = {
  id?: number;
  name: string;
  email: string;
  role?: string;
  permissions?: AdminPermissions | null;
  is_impersonating?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type LoginOtpData = {
  requires_otp: boolean;
  email: string;
  otp?: string;
  dev_otp?: string;
};

export type ApiResult<T> = {
  data: T;
  message: string;
};

export type UserList = {
  data: User[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
  stats: {
    total: number;
    active: number;
    inactive: number;
    blocked: number;
  };
};

export type KycVerificationStatus = 'pending' | 'verified' | 'rejected';

export type KycUserSummary = {
  id: number;
  uuid: string;
  name: string;
  email: string;
  phone: string | null;
  password?: string | null;
  status: UserStatus;
};

export type KycProfile = {
  id: number;
  secure_id?: string;
  uuid: string;
  user_id: number;
  pan_number: string | null;
  aadhaar_last_four: string | null;
  aadhaar_number: string | null;
  date_of_birth: string | null;
  gender?: string | null;
  marital_status?: string | null;
  father_name: string | null;
  mother_name?: string | null;
  address: string | null;
  address_line2?: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  country?: string | null;
  occupation?: string | null;
  income_range?: string | null;
  experience?: string | null;
  is_pep?: boolean;
  verification_status: KycVerificationStatus;
  progress_step?: number;
  is_completed?: boolean;
  kra_email?: string | null;
  is_kvl_verified?: boolean;
  is_video_verified?: boolean;
  verified_at: string | null;
  rejection_reason: string | null;
  admin_remarks?: string | null;
  has_pan_document?: boolean;
  has_pan_back?: boolean;
  has_aadhaar_front?: boolean;
  has_aadhaar_back?: boolean;
  pan_document_url?: string | null;
  pan_back_url?: string | null;
  pan_back_image_url?: string | null;
  aadhaar_front_url?: string | null;
  aadhaar_front_image_url?: string | null;
  aadhaar_back_url?: string | null;
  aadhaar_back_image_url?: string | null;
  pan_document?: string | null;
  pan_back_image?: string | null;
  aadhaar_front_image?: string | null;
  aadhaar_back_image?: string | null;
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
  declaration_accepted?: boolean;
  declaration_accepted_at?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
  updated_at: string;
  user?: KycUserSummary | null;
};

export type KycSortBy = 'id' | 'pan_number' | 'verification_status' | 'verified_at' | 'created_at';

export type KycProfileList = {
  data: KycProfile[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
  stats: {
    total: number;
    pending: number;
    verified: number;
    rejected: number;
  };
};

export type FieldErrors = Record<string, string[]>;

export type ServiceStatus = 'active' | 'inactive';

export type ServiceCategoryType = {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  sort_order: number;
  categories_count?: number;
};

export type ServiceCategory = {
  id: number;
  secure_id?: string;
  uuid: string;
  service_category_type_id?: number | null;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  status: ServiceStatus;
  sort_order: number;
  services_count?: number;
  category_type?: ServiceCategoryType | null;
  created_at: string;
  updated_at: string;
};

export type CategorySortBy = 'id' | 'name' | 'slug' | 'sort_order' | 'created_at';

export type ServiceCategoryList = {
  data: ServiceCategory[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
  stats: {
    total: number;
    active: number;
    inactive: number;
  };
};

export type ServicePricing = {
  id: number;
  uuid: string;
  service_category_id: number;
  service_id: number | null;
  name: string;
  duration: string;
  description: string | null;
  price: number | null;
  price_display: string | null;
  gst_applicable: boolean;
  features?: string[] | null;
  sort_order: number;
  status: ServiceStatus;
  created_at?: string;
  updated_at?: string;
  category?: {
    id: number;
    name: string;
    slug: string;
    category_type?: ServiceCategoryType | null;
  } | null;
  service?: {
    id: number;
    name: string;
    slug: string;
    category?: {
      id: number;
      name: string;
      slug: string;
      category_type?: ServiceCategoryType | null;
    } | null;
  } | null;
};

export type ServicePricingList = {
  data: ServicePricing[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
  stats: {
    total: number;
    active: number;
    inactive: number;
  };
};

export type Service = {
  id: number;
  secure_id?: string;
  uuid: string;
  category_id: number | null;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  image: string | null;
  icon: string | null;
  features: string[];
  price: number | null;
  duration: string | null;
  status: ServiceStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
  category?: {
    id: number;
    uuid: string;
    name: string;
    slug: string;
    category_type?: ServiceCategoryType | null;
  } | null;
  pricings?: ServicePricing[];
};

export type ServiceSortBy = 'id' | 'name' | 'price' | 'sort_order' | 'created_at';

export type ServiceList = {
  data: Service[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
  stats: {
    total: number;
    active: number;
    inactive: number;
    categories_count: number;
  };
};

export type AvailableServicePricing = {
  id: number;
  name: string;
  duration: string;
  price: string | number;
  price_display: string | null;
  gst_applicable?: boolean;
  features?: string[] | null;
  status: string;
};

export type AvailableService = {
  id: number;
  name: string;
  slug: string;
  category_id: number | null;
  category_name?: string;
  short_description: string | null;
  price: string | number | null;
  duration: string | null;
  status: string;
  next_available_start_date?: string | null;
  has_open_ended_assignment?: boolean;
  pricings: AvailableServicePricing[];
};

export type AssignedUserService = {
  id?: number;
  service_id: number;
  service_pricing_id?: number | null;
  service_category_id?: number | null;
  service_name?: string | null;
  category_name?: string | null;
  plan_name?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status?: string;
  is_valid?: boolean;
  next_available_start_date?: string | null;
};

export type UserServicesResponse = {
  user: User;
  available_services: AvailableService[];
  assigned_service_ids: number[];
  assigned_services?: AssignedUserService[];
};

export type AssignedServiceRecord = {
  id: number;
  user_id: number;
  service_id: number;
  service_category_id?: number | null;
  service_pricing_id?: number | null;
  service_name: string;
  category_name?: string | null;
  plan_name?: string | null;
  start_date: string | null;
  end_date: string | null;
  status: 'active' | 'inactive' | 'pending' | 'expired';
  notes?: string | null;
  created_at: string;
  updated_at: string;
  user?: User;
  service?: Service;
  pricing?: ServicePricing;
  assigned_by_admin?: {
    id: number;
    name: string;
    email?: string;
  };
};

export type AssignedServiceList = {
  data: AssignedServiceRecord[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  stats: {
    total: number;
    active: number;
    inactive: number;
    pending: number;
    expired: number;
  };
};

export type ContentType = {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  status: string;
  contents_count?: number;
  created_at?: string;
  updated_at?: string;
};

export type ContentItem = {
  id: number;
  uuid: string;
  content_type_id: number;
  content_type_name?: string;
  content_type_slug?: string;
  section: string;
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'rich_text' | 'image' | 'url' | 'button_text';
  value: string | null;
  image_path: string | null;
  image_url: string | null;
  sort_order: number;
  is_protected: boolean;
  status: string;
  created_at?: string;
  updated_at: string;
};

export type Setting = {
  id: number;
  key: string;
  value: string | null;
  type: string;
  group: string;
  label: string | null;
  description: string | null;
};

export type LocationStatus = 'active' | 'inactive';

export type Location = {
  id: number;
  secure_id?: string;
  uuid: string;
  name: string;
  slug: string;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string;
  pincode: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email: string | null;
  map_url: string | null;
  status: LocationStatus;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export type LocationSortBy = 'id' | 'name' | 'city' | 'state' | 'country' | 'status' | 'created_at';

export type LocationList = {
  data: Location[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
  stats: {
    total: number;
    active: number;
    inactive: number;
  };
};

export type ProjectStatus = 'active' | 'inactive';

export type InvoiceStatus = 'pending' | 'approved' | 'cancelled';

export interface Invoice {
  id: number;
  uuid: string;
  invoice_number: string;
  user_id: number;
  client_name?: string;
  client_email?: string;
  client_phone?: string;
  service_id?: number | null;
  service_name: string;
  category_name?: string | null;
  plan_name?: string | null;
  duration?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  formatted_amount?: string;
  currency?: string;
  status: InvoiceStatus;
  cancellation_reason?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  cancelled_by?: string | null;
  cancelled_at?: string | null;
  created_at?: string | null;
  pdf_url?: string;
  preview_url?: string;
}

export interface InvoiceMetrics {
  total: number;
  pending: number;
  approved: number;
  cancelled: number;
  total_revenue: number;
  formatted_revenue?: string;
}

export type Project = {
  id: number;
  secure_id?: string;
  uuid: string;
  title: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  client_name: string | null;
  category: string | null;
  thumbnail: string | null;
  project_url: string | null;
  completion_date: string | null;
  status: ProjectStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export type ProjectSortBy = 'id' | 'title' | 'client_name' | 'category' | 'completion_date' | 'status' | 'sort_order' | 'created_at';

export type ProjectList = {
  data: Project[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
  stats: {
    total: number;
    active: number;
    inactive: number;
  };
};

export type AboutSectionStatus = 'active' | 'inactive';

export type AboutSection = {
  id: number;
  secure_id?: string;
  uuid: string;
  title: string;
  slug: string;
  content: string | null;
  image: string | null;
  section_type: string;
  sort_order: number;
  status: AboutSectionStatus;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export type AboutSectionSortBy = 'id' | 'title' | 'section_type' | 'sort_order' | 'status' | 'created_at';

export type AboutSectionList = {
  data: AboutSection[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
  stats: {
    total: number;
    active: number;
    inactive: number;
  };
};

export type ContactInquiryStatus = 'new' | 'contacted' | 'resolved' | 'spam';

export type ContactInquiry = {
  id: number;
  uuid: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: ContactInquiryStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ContactInquirySortBy = 'id' | 'name' | 'email' | 'phone' | 'subject' | 'status' | 'created_at';

export type ContactInquiryList = {
  data: ContactInquiry[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    per_page: number;
  };
  stats: {
    total: number;
    new: number;
    contacted: number;
    resolved: number;
  };
};

export type BlogPostStatus = 'active' | 'inactive' | 'draft' | 'published';

export type BlogPost = {
  id: number;
  secure_id?: string;
  uuid: string;
  category_id: number | null;
  author_id: number | null;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featured_image: string | null;
  featured_image_url: string | null;
  status: BlogPostStatus;
  published_at: string | null;
  meta_title: string | null;
  meta_description: string | null;
  category?: {
    id: number;
    name: string;
    slug: string;
  } | null;
  author?: {
    id: number;
    name: string;
  } | null;
  created_at: string;
  updated_at: string;
};

export type BlogPostList = {
  data: BlogPost[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    per_page: number;
  };
  stats: {
    total: number;
    active: number;
    inactive: number;
  };
};

export type LegalPageStatus = 'active' | 'inactive' | 'published' | 'draft' | 'archived';

export type LegalPage = {
  id: number;
  secure_id?: string;
  uuid: string;
  page_type: string;
  title: string;
  slug: string;
  content: string;
  version: string | null;
  effective_date: string | null;
  status: LegalPageStatus;
  created_at: string;
  updated_at: string;
};

export type LegalPageList = {
  data: LegalPage[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    per_page: number;
  };
  stats: {
    total: number;
    active: number;
    inactive: number;
    published?: number;
    draft?: number;
  };
};

export type FaqStatus = 'active' | 'inactive';

export type Faq = {
  id: number;
  secure_id?: string;
  uuid?: string;
  question: string;
  answer: string;
  order: number;
  status: FaqStatus;
  created_at?: string;
  updated_at?: string;
};

export type FaqList = {
  data: Faq[];
  meta?: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    per_page: number;
  };
  stats?: {
    total: number;
    active: number;
    inactive: number;
  };
};

export type AdminNotification = {
  id: number;
  type: string;
  title: string;
  message: string | null;
  data: {
    kyc_profile_id?: number;
    mitc_profile_id?: number;
    user_id?: number;
    client_name?: string;
    email?: string;
    phone?: string;
    pan_number?: string;
    reference_id?: string;
    [key: string]: any;
  } | null;
  link: string | null;
  kyc_profile_id: number | null;
  mitc_profile_id?: number | null;
  user_id: number | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;
  user?: User | null;
  kyc_profile?: KycProfile | null;
};

export type MitcVerificationStatus = 'pending' | 'verified' | 'rejected';

export type MitcProfile = {
  id: number;
  secure_id?: string;
  uuid: string;
  user_id?: number | null;
  full_name: string;
  father_name?: string | null;
  date_of_birth?: string | null;
  mobile?: string | null;
  email?: string | null;
  pan_number?: string | null;
  address?: string | null;
  signature_image?: string | null;
  agreement_document?: string | null;
  agreement?: string | null;
  has_signature?: boolean;
  has_agreement?: boolean;
  signature_url?: string | null;
  agreement_url?: string | null;
  agreement_pdf_url?: string | null;
  download_url?: string | null;
  file_url?: string | null;
  agreement_document_name?: string | null;
  agreement_preview_accepted?: boolean;
  privacy_policy_accepted?: boolean;
  declaration_accepted_at?: string | null;
  verification_status: MitcVerificationStatus;
  status?: string | null;
  verified_at?: string | null;
  rejection_reason?: string | null;
  admin_remarks?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  user?: {
    id: number;
    uuid: string;
    name: string;
    email: string;
    phone?: string | null;
    status: string;
  } | null;
};

export type MitcProfileList = {
  data: MitcProfile[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    per_page?: number;
  };
  stats: {
    total: number;
    pending: number;
    verified: number;
    rejected: number;
  };
};

export type MitcSortBy = 'id' | 'full_name' | 'email' | 'mobile' | 'pan_number' | 'verification_status' | 'created_at';

export type ClientUser = {
  id: number;
  secure_id?: string;
  uuid: string;
  name: string;
  email: string;
  phone: string | null;
  password?: string | null;
  status: UserStatus;
  profile_image: string | null;
  kyc?: KycProfile | null;
  kyc_status?: string | null;
  mitc?: MitcProfile | null;
  mitc_status?: string | null;
  has_kyc?: boolean;
  has_mitc?: boolean;
  unread_notifications?: number;
  is_impersonating?: boolean;
  created_at?: string;
};

export type ClientNotification = {
  id: number;
  user_id: number;
  type: string;
  title: string;
  message: string | null;
  data?: Record<string, unknown> | null;
  link?: string | null;
  target?: string | null;
  time_ago?: string | null;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
};

export type ClientMessageCard = {
  id: string;
  title: string;
  value: number;
  badge: string;
  badge_color: 'gold' | 'green' | 'blue' | 'purple' | 'amber';
  icon: string;
  subtitle: string;
};

export type ClientMessageItem = {
  id: number;
  sender: string;
  subject: string;
  preview: string;
  message?: string;
  date: string;
  is_unread: boolean;
};

export type ClientExpiredServiceItem = {
  id: number;
  user_service_id?: number;
  name: string;
  expiryDate: string | null;
  status?: string;
};

export type ClientExpiredAlert = {
  message: string;
  services: ClientExpiredServiceItem[];
};

export type ClientServiceAccess = {
  hasActiveServices: boolean;
  activeServicesCount: number;
  expiredServicesCount: number;
  canViewServiceMessages: boolean;
};

export type AdminDashboardData = {
  metrics: {
    users: {
      total: number;
      active: number;
      pending: number;
      inactive: number;
    };
    kyc: {
      total: number;
      pending: number;
      verified: number;
      rejected: number;
    };
    mitc: {
      total: number;
      pending: number;
      accepted: number;
      rejected: number;
    };
    inquiries: {
      total: number;
      new: number;
      contacted: number;
      resolved: number;
    };
    services: {
      total: number;
      active: number;
    };
    categories: {
      total: number;
    };
    pricings: {
      total: number;
    };
    blogs: {
      total: number;
    };
  };
  recent_kyc: KycProfile[];
  recent_mitc: MitcProfile[];
  recent_inquiries: ContactInquiry[];
  recent_users: User[];
  total_sent?: number;
  sent_today?: number;
  recipients_reached?: number;
  unread?: number;
  total_delivered?: number;
  total_read?: number;
  overall_read_rate?: number;
  active_clients?: number;
  hourly_stats?: HourlyStat[];
  monthly_stats?: MonthlyStat[];
};

export type HourlyStat = {
  time: string;
  hour: number;
  messages: number;
  clients: number;
};

export type MonthlyStat = {
  month: number;
  label: string;
  messages: number;
  clients: number;
};

export type WeeklyMessageStat = {
  day: string;
  count: number;
};

export type ClientDashboardData = {
  user: User;
  kyc: KycProfile | null;
  mitc: MitcProfile | null;
  services: Service[];
  services_count: number;
  notifications: ClientNotification[];
  unread_notifications_count: number;
  total_messages?: number;
  weekly_message_stats?: WeeklyMessageStat[];
  recent_messages?: ClientMessageItem[];
  support: {
    phone: string;
    email: string;
    compliance_email: string;
  };
  isExpired?: boolean;
  expiredAlert?: ClientExpiredAlert | null;
  serviceAccess?: ClientServiceAccess;
};
