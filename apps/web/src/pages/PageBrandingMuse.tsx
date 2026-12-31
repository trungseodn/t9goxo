import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useZTTeamFacebookStore } from '../stores/facebookStore';
import { useUIStore } from '../stores/uiStore';
import CustomDropdown from '../components/CustomDropdown';
import api from '../services/api';

/** Danh sách Preset Chủ Đề được tối ưu hóa cho Muse.ai & Meta Graph API (100% English Bio & Description) */
const THEME_PRESETS = [
  {
    id: 'story_narrative',
    name: '📖 Kể Chuyện Đời Sống & Cảm Xúc (Story)',
    desc: 'Tone màu điện ảnh ấm áp, câu chuyện đời sống, nhân văn, tình cảm chạm đến trái tim.',
    avatarPrompt: 'Create a 1:1 square emotive profile picture avatar for a narrative storytelling page named "{PAGE_NAME}". Theme: heartfelt human stories, life drama and emotional narrative, warm golden hour lighting, deep atmospheric textures, elegant artistic symbol, 8k resolution, photorealistic.',
    coverPrompt: 'Create a breathtaking 16:9 cinematic cover banner for "{PAGE_NAME}". Theme: emotional storytelling journey, human life narrative, picturesque cinematic landscape with warm nostalgic lighting, deeply evocative atmosphere, 8k masterpiece.',
    bioTemplate: '{PAGE_NAME} — Heartfelt human stories & inspiring life journeys.',
    descTemplate: 'Welcome to {PAGE_NAME}. Your daily destination for emotional life stories, heartwarming human experiences, and touching narratives that inspire and heal.',
  },
  {
    id: 'drama_story',
    name: '🎭 Kịch Tính & Góc Khuất Cuộc Đời (Drama Story)',
    desc: 'Không khí ly kỳ, kịch tính, những tình huống trắc trở, xung đột và bài học cuộc sống.',
    avatarPrompt: 'Create a 1:1 square profile picture avatar for a drama storytelling page named "{PAGE_NAME}". Theme: life drama, emotional tension, unexpected twists, cinematic chiaroscuro lighting, high contrast, subtle iconic symbol, photorealistic, 8k.',
    coverPrompt: 'Create an intense 16:9 cinematic widescreen Facebook cover banner for "{PAGE_NAME}". Theme: compelling life drama, emotional confrontation, moody atmospheric lighting, cinematic storytelling composition, photorealistic, 8k resolution.',
    bioTemplate: '{PAGE_NAME} — Gripping life drama, shocking twists & raw human emotions.',
    descTemplate: 'Welcome to {PAGE_NAME}. Dive into captivating life dramas, unexpected plot twists, real-world confessions, and deep emotional turning points you cannot miss.',
  },
  {
    id: 'inspiring_story',
    name: '✨ Câu Chuyện Truyền Cảm Hứng (Inspiring Story)',
    desc: 'Ánh sáng rực rỡ, niềm hy vọng, vượt khó vươn lên và những giá trị sống tích cực.',
    avatarPrompt: 'Create a 1:1 square uplifting profile picture avatar for an inspirational storytelling page named "{PAGE_NAME}". Theme: hope, resilience, overcoming adversity, bright cinematic sunrise lighting, inspiring aesthetic emblem, photorealistic, 8k.',
    coverPrompt: 'Create an awe-inspiring 16:9 panoramic cinematic Facebook cover banner for "{PAGE_NAME}". Theme: journey of hope and triumph, breathtaking horizon, golden morning glow, cinematic storytelling, 8k resolution.',
    bioTemplate: '{PAGE_NAME} — Empowering stories of resilience, hope & triumphant journeys.',
    descTemplate: 'Welcome to {PAGE_NAME}. Fuel your daily inspiration with remarkable real-life stories of overcoming adversity, boundless hope, and human triumph.',
  },
  {
    id: 'history_mystery',
    name: '📜 Lịch Sử & Bí Ẩn Cổ Xưa (History)',
    desc: 'Tư liệu cổ kính, bóng tối điện ảnh, chi tiết huyền bí và không gian lưu trữ tài liệu.',
    avatarPrompt: 'Create a 1:1 square iconic profile picture avatar for a storytelling page named "{PAGE_NAME}". Theme: historical mysteries, lost archives, and forgotten secrets. Cinematic dramatic lighting, rich atmospheric textures, deep shadows, 8k resolution, minimalist emblem style, photorealistic.',
    coverPrompt: 'Create a breathtaking cinematic 16:9 widescreen Facebook cover banner for "{PAGE_NAME}". Theme: ancient historical archive, mysterious documents, dramatic storytelling mood, rich vintage textures, volumetric lighting, photorealistic masterpiece, 8k.',
    bioTemplate: '{PAGE_NAME} — Uncovering lost history, ancient secrets & forgotten empires.',
    descTemplate: 'Step into the past with {PAGE_NAME}. Explore legendary historical enigmas, ancient civilizations, secret archives, and dramatic chronicles of world history.',
  },
  {
    id: 'unsolved_cases',
    name: '🔍 Hồ Sơ Vụ Án & Ly Kỳ (Mystery Case)',
    desc: 'Không khí trinh thám, điều tra bí mật, ánh đèn neon mờ ảo, bóng đêm kịch tính.',
    avatarPrompt: 'Create a 1:1 square profile picture avatar for a mystery investigation page named "{PAGE_NAME}". Theme: unsolved cold cases, detective archives, dark noir aesthetics. High contrast, cinematic chiaroscuro lighting, subtle emblem symbol, photorealistic, 8k.',
    coverPrompt: 'Create an intense 16:9 cinematic widescreen Facebook cover banner for "{PAGE_NAME}". Theme: detective case files, investigative journalism, atmospheric fog, moody dramatic street lighting, photorealistic cinematic storytelling, 8k resolution.',
    bioTemplate: '{PAGE_NAME} — True crime files, mysterious cases & investigative deep dives.',
    descTemplate: 'Welcome to {PAGE_NAME}. Exploring eerie cold case files, forensic investigations, unsolved mysteries, and psychological deep dives from around the world.',
  },
  {
    id: 'modern_editorial',
    name: '⚡ Khám Phá & Đời Sống Hiện Đại',
    desc: 'Phong cách hiện đại, tương phản cao, góc nhìn báo chí và khám phá thế giới.',
    avatarPrompt: 'Create a 1:1 modern minimalist profile picture avatar for a storytelling media page named "{PAGE_NAME}". Bold visual identity, clean typography badge, striking contrast, sleek studio lighting, 8k resolution.',
    coverPrompt: 'Create an ultra-modern 16:9 documentary editorial cover banner for "{PAGE_NAME}". Dynamic composition, global perspectives, high-impact cinematic aesthetics, clean visual storytelling, 8k.',
    bioTemplate: '{PAGE_NAME} — Fresh perspectives, cultural trends & modern life insights.',
    descTemplate: 'Welcome to {PAGE_NAME}. Delivering fresh perspectives on contemporary society, cultural trends, and compelling visual stories that shape our modern world.',
  },
  {
    id: 'custom',
    name: '✍️ Tùy Biến Tự Do',
    desc: 'Tự nhập câu lệnh prompt và mô tả chi tiết theo phong cách riêng của bạn (100% English).',
    avatarPrompt: '',
    coverPrompt: '',
    bioTemplate: '{PAGE_NAME} — Daily stories, original highlights & meaningful moments.',
    descTemplate: 'Welcome to the official page of {PAGE_NAME}. Follow us for inspiring stories, original content, and daily community updates.',
  },
];

export default function PageBrandingMuse() {
  const navigate = useNavigate();
  const { pages, ztteam_fetchPagesFromDB } = useZTTeamFacebookStore();
  const { ztteam_showToast, ztteam_showConfirm } = useUIStore();

  /** State Điều hướng Tabs chính */
  const [activeTab, setActiveTab] = useState<1 | 2 | 3>(1);

  /** Bộ lọc theo Meta App, ID BM & Tìm kiếm */
  const [selectedBmId, setSelectedBmId] = useState<string>('all');
  const [selectedAppId, setSelectedAppId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'missing_only' | 'missing_cover' | 'missing_avatar' | 'missing_bio' | 'has_branding' | 'all'>('missing_only');
  const [tab3FilterMode, setTab3FilterMode] = useState<'all' | 'has_branding' | 'missing' | 'in_queue'>('all');

  /** Danh sách ID Page được chọn */
  const [selectedPageIds, setSelectedPageIds] = useState<string[]>([]);

  /** Cấu hình Tác Vụ Độc Lập (Có thể chọn riêng không bắt buộc đi kèm với avatar) */
  const [enableAvatar, setEnableAvatar] = useState<boolean>(true);
  const [enableCover, setEnableCover] = useState<boolean>(true);
  const [enableBioDesc, setEnableBioDesc] = useState<boolean>(true);

  /** Cấu hình Prompt Studio & Bio/Desc */
  const [selectedThemeId, setSelectedThemeId] = useState<string>('story_narrative');
  const [customAvatarPrompt, setCustomAvatarPrompt] = useState<string>(THEME_PRESETS[0].avatarPrompt);
  const [customCoverPrompt, setCustomCoverPrompt] = useState<string>(THEME_PRESETS[0].coverPrompt);
  const [customBioTemplate, setCustomBioTemplate] = useState<string>(THEME_PRESETS[0].bioTemplate || '');
  const [customDescTemplate, setCustomDescTemplate] = useState<string>(THEME_PRESETS[0].descTemplate || '');
  const [isSubmittingBioOnly, setIsSubmittingBioOnly] = useState<boolean>(false);
  const [includePageNameText, setIncludePageNameText] = useState<boolean>(true);
  const [autoApplyFacebook, setAutoApplyFacebook] = useState<boolean>(true);
  const [syncNameBeforeDraw, setSyncNameBeforeDraw] = useState<boolean>(true);

  /** Trạng thái Hàng Đợi & Tiến Trình */
  const [queueStatus, setQueueStatus] = useState<any>(null);
  const [isSubmittingQueue, setIsSubmittingQueue] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isSyncingNames, setIsSyncingNames] = useState<boolean>(false);
  const [isApplyingFacebook, setIsApplyingFacebook] = useState<string | null>(null);

  /** State Modal Vẽ Lại (Redraw Avatar & Banner khi đã đổi tên Page) */
  const [redrawTargetPages, setRedrawTargetPages] = useState<any[] | null>(null);
  const [redrawAvatar, setRedrawAvatar] = useState<boolean>(true);
  const [redrawCover, setRedrawCover] = useState<boolean>(true);
  const [redrawBioDesc, setRedrawBioDesc] = useState<boolean>(true);
  const [redrawSyncName, setRedrawSyncName] = useState<boolean>(true);
  const [redrawAutoApply, setRedrawAutoApply] = useState<boolean>(true);
  const [redrawIncludeNameText, setRedrawIncludeNameText] = useState<boolean>(true);
  const [redrawThemeId, setRedrawThemeId] = useState<string>('story_narrative');
  const [redrawAvatarPrompt, setRedrawAvatarPrompt] = useState<string>(THEME_PRESETS[0].avatarPrompt);
  const [redrawCoverPrompt, setRedrawCoverPrompt] = useState<string>(THEME_PRESETS[0].coverPrompt);
  const [redrawBioTemplate, setRedrawBioTemplate] = useState<string>(THEME_PRESETS[0].bioTemplate || '');
  const [redrawDescTemplate, setRedrawDescTemplate] = useState<string>(THEME_PRESETS[0].descTemplate || '');
  const [isSubmittingRedraw, setIsSubmittingRedraw] = useState<boolean>(false);

  /** Tải lại dữ liệu khi vào trang */
  const refreshData = async () => {
    setIsRefreshing(true);
    try {
      await ztteam_fetchPagesFromDB();
      const res = await api.get('/facebook/pages/branding/queue-status');
      if (res.data?.success) {
        setQueueStatus(res.data);
      }
    } catch (e: any) {
      console.warn('Lỗi tải queue status:', e.message);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    refreshData();
    /** Polling nhẹ trạng thái hàng đợi mỗi 10 giây nếu đang ở Tab 3 */
    const interval = setInterval(() => {
      api.get('/facebook/pages/branding/queue-status')
        .then(res => {
          if (res.data?.success) setQueueStatus(res.data);
        })
        .catch(() => {});
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  /** Toàn bộ Fanpage đang hoạt động */
  const activePages = useMemo(() => {
    return pages.filter(p => p.isActive !== false);
  }, [pages]);

  /** Danh sách ID Business Manager (BM) duy nhất */
  const uniqueBmList = useMemo(() => {
    const map = new Map<string, { key: string; businessId: string | null; businessName: string; count: number }>();
    for (const p of activePages) {
      const bId = p.businessId ? String(p.businessId).trim() : null;
      const key = bId ? `bm:${bId}` : 'no_bm';
      const bName = p.businessName || (bId ? 'Doanh Nghiệp BM' : 'Tài Khoản Cá Nhân');
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { key, businessId: bId, businessName: bName, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.businessId && !b.businessId) return -1;
      if (!a.businessId && b.businessId) return 1;
      return b.count - a.count;
    });
  }, [activePages]);

  /** Options chuẩn cho CustomDropdown lọc theo từng ID BM */
  const bmDropdownOptions = useMemo(() => {
    return [
      { value: 'all', label: `🏢 Tất cả ID BM (${activePages.length} Page)` },
      ...uniqueBmList.map(bm => ({
        value: bm.key,
        label: bm.businessId
          ? `🏢 ID BM: ${bm.businessId} — ${bm.businessName} (${bm.count} Page)`
          : `👤 Cá nhân / Không có ID BM (${bm.count} Page)`,
      })),
    ];
  }, [activePages.length, uniqueBmList]);

  /** Hàm kiểm tra 1 Page có thuộc ID BM đang chọn hay không */
  const matchesSelectedBm = (p: any, bmKey: string = selectedBmId) => {
    if (bmKey === 'all') return true;
    const bId = p.businessId ? String(p.businessId).trim() : null;
    if (bmKey === 'no_bm') return !bId;
    if (bmKey.startsWith('bm:')) {
      return bId === bmKey.slice(3);
    }
    return bId === bmKey;
  };

  /** Danh sách Fanpage thuộc ID BM đang chọn */
  const bmScopedPages = useMemo(() => {
    return activePages.filter(p => matchesSelectedBm(p, selectedBmId));
  }, [activePages, selectedBmId]);

  /** Danh sách Meta App (theo từng App ID duy nhất trong phạm vi BM đang chọn) */
  const uniqueMetaAppList = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        appId: string | null;
        appName: string;
        ownerName: string | null;
        count: number;
      }
    >();
    for (const p of bmScopedPages) {
      const aId = p.appId ? String(p.appId).trim() : null;
      const key = aId ? `app:${aId}` : 'no_app';
      const aName = p.appName || (aId ? 'Meta App' : 'Chưa gán Meta App');
      const owner = p.ownerName ? String(p.ownerName).trim() : null;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (!existing.ownerName && owner) existing.ownerName = owner;
      } else {
        map.set(key, { key, appId: aId, appName: aName, ownerName: owner, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.appId && !b.appId) return -1;
      if (!a.appId && b.appId) return 1;
      const nameCmp = a.appName.localeCompare(b.appName);
      if (nameCmp !== 0) return nameCmp;
      return (a.ownerName || '').localeCompare(b.ownerName || '');
    });
  }, [bmScopedPages]);

  /** Options chuẩn cho CustomDropdown lọc chia theo từng Meta App */
  const metaAppDropdownOptions = useMemo(() => {
    return [
      { value: 'all', label: `📱 Tất cả Meta App (${bmScopedPages.length} Page)` },
      ...uniqueMetaAppList.map(app => {
        if (!app.appId) {
          return {
            value: app.key,
            label: `👤 Không có Meta App (${app.count} Page)`,
          };
        }
        const ownerSuffix = app.ownerName && app.ownerName !== app.appName ? ` — ${app.ownerName}` : '';
        return {
          value: app.key,
          label: `📱 ${app.appName}${ownerSuffix} • ID: ${app.appId} (${app.count} Page)`,
        };
      }),
    ];
  }, [bmScopedPages.length, uniqueMetaAppList]);

  /** Hàm kiểm tra 1 Page có thuộc Meta App đang chọn hay không */
  const matchesSelectedApp = (p: any, appKey: string = selectedAppId) => {
    if (appKey === 'all') return true;
    const aId = p.appId ? String(p.appId).trim() : null;
    if (appKey === 'no_app') return !aId;
    if (appKey.startsWith('app:')) {
      return aId === appKey.slice(4);
    }
    return aId === appKey;
  };

  /** Danh sách Fanpage thuộc đồng thời ID BM & Meta App đang chọn */
  const scopedPages = useMemo(() => {
    return bmScopedPages.filter(p => matchesSelectedApp(p, selectedAppId));
  }, [bmScopedPages, selectedAppId]);

  /** Thông tin Meta App đang chọn (để hiển thị badge tóm tắt) */
  const selectedMetaAppInfo = useMemo(() => {
    if (selectedAppId === 'all') return null;
    return uniqueMetaAppList.find(a => a.key === selectedAppId) || null;
  }, [selectedAppId, uniqueMetaAppList]);

  /** Danh sách Fanpage sau khi lọc ở Tab 1 */
  const filteredPages = useMemo(() => {
    return scopedPages.filter(p => {
      /** Lọc theo Search (Tên Page, ID Page, Meta App, System User, ID BM, Tên BM) */
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = (p.name || '').toLowerCase().includes(q);
        const matchId = (p.fb_page_id || p.id || '').toLowerCase().includes(q);
        const matchAppId = (p.appId || '').toLowerCase().includes(q);
        const matchAppName = (p.appName || '').toLowerCase().includes(q);
        const matchOwner = (p.ownerName || '').toLowerCase().includes(q);
        const matchBmId = (p.businessId || '').toLowerCase().includes(q);
        const matchBmName = (p.businessName || '').toLowerCase().includes(q);
        if (!matchName && !matchId && !matchAppId && !matchAppName && !matchOwner && !matchBmId && !matchBmName) return false;
      }

      /** Lọc theo Trạng thái Nhận diện */
      const hasAvatar = !!p.brandingAvatarUrl;
      const hasCover = !!p.brandingCoverUrl;
      const hasBio = !!(p.brandingBio || (p as any).branding_bio);

      if (filterMode === 'missing_only') return !hasAvatar || !hasCover;
      if (filterMode === 'missing_cover') return !hasCover;
      if (filterMode === 'missing_avatar') return !hasAvatar;
      if (filterMode === 'missing_bio') return !hasBio;
      if (filterMode === 'has_branding') return hasAvatar || hasCover;

      return true;
    });
  }, [scopedPages, searchQuery, filterMode]);

  /** Danh sách Fanpage hiển thị ở Tab 3 (theo bộ lọc Meta App + ID BM + Search + Trạng thái Tab 3) */
  const tab3FilteredPages = useMemo(() => {
    return scopedPages.filter(p => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = (p.name || '').toLowerCase().includes(q);
        const matchId = (p.fb_page_id || p.id || '').toLowerCase().includes(q);
        const matchAppId = (p.appId || '').toLowerCase().includes(q);
        const matchAppName = (p.appName || '').toLowerCase().includes(q);
        const matchOwner = (p.ownerName || '').toLowerCase().includes(q);
        const matchBmId = (p.businessId || '').toLowerCase().includes(q);
        const matchBmName = (p.businessName || '').toLowerCase().includes(q);
        if (!matchName && !matchId && !matchAppId && !matchAppName && !matchOwner && !matchBmId && !matchBmName) return false;
      }

      const hasAvatar = !!p.brandingAvatarUrl;
      const hasCover = !!p.brandingCoverUrl;
      if (tab3FilterMode === 'has_branding') return hasAvatar || hasCover;
      if (tab3FilterMode === 'missing') return !hasAvatar || !hasCover;
      if (tab3FilterMode === 'in_queue') {
        return p.brandingStatus === 'PENDING' || p.brandingStatus === 'PROCESSING' || p.brandingStatus === 'FAILED';
      }
      return true;
    });
  }, [scopedPages, searchQuery, tab3FilterMode]);

  /** Đổi Preset Chủ đề (Tab 2) */
  const handleSelectThemePreset = (themeId: string) => {
    setSelectedThemeId(themeId);
    const preset = THEME_PRESETS.find(t => t.id === themeId);
    if (preset && themeId !== 'custom') {
      setCustomAvatarPrompt(preset.avatarPrompt);
      setCustomCoverPrompt(preset.coverPrompt);
      if (preset.bioTemplate) setCustomBioTemplate(preset.bioTemplate);
      if (preset.descTemplate) setCustomDescTemplate(preset.descTemplate);
    }
  };

  /** Đổi Preset Chủ đề trong Modal Vẽ Lại */
  const handleSelectRedrawTheme = (themeId: string) => {
    setRedrawThemeId(themeId);
    const preset = THEME_PRESETS.find(t => t.id === themeId);
    if (preset && themeId !== 'custom') {
      setRedrawAvatarPrompt(preset.avatarPrompt);
      setRedrawCoverPrompt(preset.coverPrompt);
      if (preset.bioTemplate) setRedrawBioTemplate(preset.bioTemplate);
      if (preset.descTemplate) setRedrawDescTemplate(preset.descTemplate);
    }
  };

  /** Mở Modal Vẽ Lại cho 1 Page hoặc nhiều Page */
  const handleOpenRedrawModal = (targetPages: any[]) => {
    if (!targetPages || targetPages.length === 0) {
      ztteam_showToast('Vui lòng chọn ít nhất 1 Fanpage để vẽ lại', 'error');
      return;
    }
    setRedrawTargetPages(targetPages);
    setRedrawAvatar(true);
    setRedrawCover(true);
    setRedrawBioDesc(true);
    setRedrawSyncName(true);
    setRedrawAutoApply(autoApplyFacebook);
    setRedrawIncludeNameText(includePageNameText);

    const firstTheme = targetPages[0]?.brandingTheme || selectedThemeId || 'story_narrative';
    const matchedPreset = THEME_PRESETS.find(t => t.id === firstTheme) || THEME_PRESETS[0];
    setRedrawThemeId(matchedPreset.id);
    if (matchedPreset.id !== 'custom') {
      setRedrawAvatarPrompt(matchedPreset.avatarPrompt);
      setRedrawCoverPrompt(matchedPreset.coverPrompt);
      setRedrawBioTemplate(matchedPreset.bioTemplate || customBioTemplate);
      setRedrawDescTemplate(matchedPreset.descTemplate || customDescTemplate);
    } else {
      setRedrawAvatarPrompt(customAvatarPrompt);
      setRedrawCoverPrompt(customCoverPrompt);
      setRedrawBioTemplate(customBioTemplate);
      setRedrawDescTemplate(customDescTemplate);
    }
  };

  /** Xác nhận gửi yêu cầu Vẽ Lại Avatar & Ảnh Bìa vào hàng đợi Muse */
  const handleConfirmRedrawSubmit = async () => {
    if (!redrawTargetPages || redrawTargetPages.length === 0) return;
    if (!redrawAvatar && !redrawCover) {
      ztteam_showToast('Vui lòng bật ít nhất 1 mục: Vẽ lại Avatar (1:1) hoặc Ảnh bìa (16:9)', 'error');
      return;
    }

    const targetType: 'both' | 'avatar' | 'cover' = redrawAvatar && redrawCover ? 'both' : redrawAvatar ? 'avatar' : 'cover';

    try {
      setIsSubmittingRedraw(true);
      const res = await api.post('/facebook/pages/branding/bulk-queue', {
        scope: 'selected',
        pageIds: redrawTargetPages.map(p => p.fb_page_id || p.id),
        customAvatarPrompt: redrawAvatar ? redrawAvatarPrompt : undefined,
        customCoverPrompt: redrawCover ? redrawCoverPrompt : undefined,
        customBioTemplate: redrawBioDesc ? redrawBioTemplate : undefined,
        customDescTemplate: redrawBioDesc ? redrawDescTemplate : undefined,
        autoApplyBioDesc: redrawBioDesc,
        theme: redrawThemeId,
        autoApplyFacebook: redrawAutoApply,
        brandingType: targetType,
        isRedraw: true,
        syncPageNameFromFb: redrawSyncName,
        includePageNameText: redrawIncludeNameText,
      });

      if (res.data?.success) {
        ztteam_showToast(
          res.data.message || `Đã đưa ${res.data.totalQueued} Fanpage vào hàng đợi vẽ lại thành công!`,
          'success'
        );
        setRedrawTargetPages(null);
        setActiveTab(3);
        await refreshData();
      } else {
        ztteam_showToast(res.data?.message || 'Không thể đưa Fanpage vào hàng đợi vẽ lại', 'error');
      }
    } catch (err: any) {
      ztteam_showToast(err.response?.data?.message || err.message || 'Lỗi khi gửi yêu cầu vẽ lại', 'error');
    } finally {
      setIsSubmittingRedraw(false);
    }
  };

  /** Đồng bộ tên Fanpage mới nhất từ Facebook (theo Meta App, ID BM hoặc Page đã chọn) */
  const handleSyncPageNamesFromFb = async () => {
    try {
      setIsSyncingNames(true);
      const payload: { pageIds?: string[]; businessId?: string; appId?: string } = {};
      if (selectedPageIds.length > 0) {
        const selected = activePages.filter(
          p => selectedPageIds.includes(p.id) || (p.fb_page_id && selectedPageIds.includes(p.fb_page_id))
        );
        if (selected.length > 0) {
          payload.pageIds = selected.map(p => p.fb_page_id || p.id);
        }
      } else {
        if (selectedBmId !== 'all') {
          payload.businessId = selectedBmId === 'no_bm' ? 'no_bm' : selectedBmId.slice(3);
        }
        if (selectedAppId !== 'all') {
          payload.appId = selectedAppId === 'no_app' ? 'no_app' : selectedAppId.slice(4);
        }
      }

      const res = await api.post('/facebook/pages/branding/sync-names', payload);
      if (res.data?.success) {
        ztteam_showToast(res.data.message || 'Đã đồng bộ tên Fanpage từ Facebook!', res.data.updatedCount > 0 ? 'success' : 'info');
        await refreshData();
      } else {
        ztteam_showToast(res.data?.message || 'Không thể đồng bộ tên Fanpage', 'error');
      }
    } catch (err: any) {
      ztteam_showToast(err.response?.data?.message || err.message || 'Lỗi đồng bộ tên Fanpage từ Facebook', 'error');
    } finally {
      setIsSyncingNames(false);
    }
  };

  /** Xử lý Chọn tất cả các Page đang hiển thị */
  const handleToggleSelectAll = () => {
    const allFilteredIds = filteredPages.map(p => p.id);
    const isAllSelected = allFilteredIds.every(id => selectedPageIds.includes(id));
    if (isAllSelected) {
      setSelectedPageIds(prev => prev.filter(id => !allFilteredIds.includes(id)));
    } else {
      setSelectedPageIds(prev => Array.from(new Set([...prev, ...allFilteredIds])));
    }
  };

  /** Xử lý Chọn / Bỏ chọn 1 Page */
  const handleToggleSelectPage = (pageId: string) => {
    setSelectedPageIds(prev => 
      prev.includes(pageId) ? prev.filter(id => id !== pageId) : [...prev, pageId]
    );
  };

  /** Danh sách Page thực tế được nhắm mục tiêu cho tác vụ */
  const targetPagesForExecution = useMemo(() => {
    // 1. Nếu người dùng đã tích chọn cụ thể ở Tab 1
    if (selectedPageIds.length > 0) {
      const selected = activePages.filter(p => selectedPageIds.includes(p.id) || (p.fb_page_id && selectedPageIds.includes(p.fb_page_id)) || (p.internalId && selectedPageIds.includes(p.internalId)));
      if (selected.length > 0) return selected;
    }
    // 2. Nếu người dùng chỉ cập nhật Tiểu Sử & Mô Tả (không tạo ảnh):
    // Cho phép áp dụng cho TẤT CẢ các Page theo bộ lọc Meta App / ID BM / Tìm kiếm (không bị lọc mất bởi thiếu avatar/cover)
    if (!enableAvatar && !enableCover && enableBioDesc) {
      return scopedPages.filter(p => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          return (
            (p.name || '').toLowerCase().includes(q) ||
            (p.fb_page_id || p.id || '').toLowerCase().includes(q) ||
            (p.appId || '').toLowerCase().includes(q) ||
            (p.appName || '').toLowerCase().includes(q) ||
            (p.ownerName || '').toLowerCase().includes(q) ||
            (p.businessId || '').toLowerCase().includes(q) ||
            (p.businessName || '').toLowerCase().includes(q)
          );
        }
        return true;
      });
    }
    // 3. Mặc định dùng filteredPages
    return filteredPages;
  }, [activePages, selectedPageIds, filteredPages, enableAvatar, enableCover, enableBioDesc, scopedPages, searchQuery]);

  /** Đưa Fanpage đã chọn vào Hàng Đợi Muse */
  const handleQueueBrandingSubmit = async () => {
    const targetPages = targetPagesForExecution;

    if (targetPages.length === 0) {
      ztteam_showToast('Vui lòng chọn ít nhất 1 Fanpage để đưa vào hàng đợi', 'error');
      return;
    }

    const targetType: 'both' | 'avatar' | 'cover' = enableAvatar && enableCover ? 'both' : enableAvatar ? 'avatar' : 'cover';
    const hasExistingBranding = targetPages.some(p => !!p.brandingAvatarUrl || !!p.brandingCoverUrl);

    const confirm = await ztteam_showConfirm(
      hasExistingBranding ? 'Xác nhận Vẽ Lại / Tạo Mới Trên Hàng Đợi Muse' : 'Xác nhận Đưa vào Hàng Đợi Muse',
      `Bạn chuẩn bị đưa ${targetPages.length} Fanpage vào hàng đợi ${hasExistingBranding ? 'vẽ lại / tạo mới' : 'tạo'} nhận diện bằng Muse.ai.\n\n` +
      `- Định dạng ảnh: ${targetType === 'both' ? 'Cả Avatar (1:1) và Ảnh bìa (16:9)' : targetType === 'avatar' ? 'Chỉ Avatar (1:1)' : 'Chỉ Ảnh bìa (16:9)'}\n` +
      `- Đồng bộ tên Page mới từ Facebook: ${syncNameBeforeDraw ? 'BẬT' : 'TẮT'}\n` +
      `- Kèm Tiểu sử & Mô tả: ${enableBioDesc ? 'BẬT (100% English)' : 'TẮT'}\n` +
      `- Tự động cập nhật Facebook: ${autoApplyFacebook ? 'BẬT' : 'TẮT (Chỉ lưu trữ)'}\n\n` +
      `Tiến trình sẽ được xử lý tự động khi Worker Muse trên máy tính hoạt động. Bạn có muốn tiếp tục?`
    );

    if (!confirm) return;

    try {
      setIsSubmittingQueue(true);
      const res = await api.post('/facebook/pages/branding/bulk-queue', {
        scope: 'selected',
        pageIds: targetPages.map(p => p.fb_page_id || p.id),
        customAvatarPrompt: enableAvatar ? customAvatarPrompt : undefined,
        customCoverPrompt: enableCover ? customCoverPrompt : undefined,
        customBioTemplate: enableBioDesc ? customBioTemplate : undefined,
        customDescTemplate: enableBioDesc ? customDescTemplate : undefined,
        autoApplyBioDesc: enableBioDesc,
        theme: selectedThemeId,
        autoApplyFacebook,
        brandingType: targetType,
        isRedraw: hasExistingBranding,
        syncPageNameFromFb: syncNameBeforeDraw,
        includePageNameText,
      });

      if (res.data?.success) {
        ztteam_showToast(res.data.message || `Đã đưa ${res.data.totalQueued} Fanpage vào hàng đợi Muse!`, 'success');
        setActiveTab(3); // Chuyển sang Tab Hàng Đợi để theo dõi
        await refreshData();
      } else {
        ztteam_showToast(res.data?.message || 'Không có Fanpage nào được thêm vào hàng đợi', 'info');
      }
    } catch (err: any) {
      ztteam_showToast(err.response?.data?.message || err.message || 'Lỗi khi gửi vào hàng đợi', 'error');
    } finally {
      setIsSubmittingQueue(false);
    }
  };

  /** Cập nhật riêng Mô tả & Tiểu sử cho các Fanpage đã chọn qua Meta Graph API (100% English, Không cần vẽ ảnh) */
  const handleBulkApplyDescriptionsOnly = async () => {
    const targetPages = targetPagesForExecution;

    if (targetPages.length === 0) {
      ztteam_showToast('Vui lòng chọn ít nhất 1 Fanpage để cập nhật mô tả', 'error');
      return;
    }

    if (!customBioTemplate.trim() && !customDescTemplate.trim()) {
      ztteam_showToast('Vui lòng nhập mẫu Tiểu sử (Bio) hoặc Mô tả (Description)', 'error');
      return;
    }

    const confirm = await ztteam_showConfirm(
      'Cập Nhật Mô Tả & Tiểu Sử (100% English) Lên Facebook',
      `Bạn chuẩn bị gửi lệnh cập nhật Mô tả & Tiểu sử trực tiếp qua Meta Graph API cho ${targetPages.length} Fanpage.\n\n` +
      `- Chủ đề: ${THEME_PRESETS.find(t => t.id === selectedThemeId)?.name || selectedThemeId}\n` +
      `- Giữ nguyên toàn bộ Avatar và Ảnh bìa hiện tại (Không cần tạo ảnh).\n` +
      `- Ngôn ngữ: 100% English chuẩn quốc tế.\n\n` +
      `Bạn có muốn tiếp tục áp dụng ngay?`
    );

    if (!confirm) return;

    try {
      setIsSubmittingBioOnly(true);
      const res = await api.post('/facebook/pages/branding/bulk-apply-descriptions', {
        pageIds: targetPages.map(p => p.fb_page_id || p.id),
        bioTemplate: customBioTemplate,
        descTemplate: customDescTemplate,
        theme: selectedThemeId,
      });

      if (res.data?.success) {
        ztteam_showToast(res.data.message || `Đã cập nhật Mô tả cho ${targetPages.length} Fanpage thành công!`, 'success');
        await refreshData();
      } else {
        ztteam_showToast(res.data?.message || 'Không thể cập nhật mô tả lên Facebook', 'error');
      }
    } catch (err: any) {
      ztteam_showToast(err.response?.data?.message || err.message || 'Lỗi khi cập nhật mô tả lên Facebook', 'error');
    } finally {
      setIsSubmittingBioOnly(false);
    }
  };

  /** Áp dụng Ảnh & Bio lên Facebook thủ công */
  const handleApplySinglePageFacebook = async (page: any) => {
    const hasImage = !!(page.brandingAvatarUrl || page.brandingCoverUrl);
    const hasBio = !!(page.brandingBio || (page as any).branding_bio);

    const descMsg = hasImage && hasBio
      ? `Hệ thống sẽ cập nhật Avatar, Ảnh bìa và Tiểu sử/Mô tả lên Fanpage "${page.name}".`
      : hasImage
      ? `Hệ thống sẽ cập nhật Avatar và Ảnh bìa lên Fanpage "${page.name}".`
      : `Hệ thống sẽ cập nhật Tiểu sử & Mô tả lên Fanpage "${page.name}".`;

    const confirm = await ztteam_showConfirm(
      'Áp Dụng Lên Facebook',
      `${descMsg} Quá trình này dùng cờ ẩn để không spam bảng tin. Bạn có muốn áp dụng?`
    );
    if (!confirm) return;

    try {
      setIsApplyingFacebook(page.id);
      const res = await api.post(`/facebook/pages/${page.id}/branding/apply`, {
        avatarUrl: page.brandingAvatarUrl || undefined,
        coverUrl: page.brandingCoverUrl || undefined,
        bio: page.brandingBio || (page as any).branding_bio || undefined,
        description: page.brandingDescription || (page as any).branding_description || undefined,
      });
      if (res.data?.success) {
        ztteam_showToast(res.data.message || `Đã cập nhật nhận diện cho Fanpage "${page.name}" thành công!`, 'success');
        await refreshData();
      }
    } catch (err: any) {
      ztteam_showToast(err.response?.data?.message || err.message || 'Lỗi khi gắn lên Facebook', 'error');
    } finally {
      setIsApplyingFacebook(null);
    }
  };

  /** Reset hoặc Hủy bỏ Job */
  const handleResetJob = async (pageId: string) => {
    try {
      await api.post(`/facebook/pages/branding/${pageId}/reset`);
      ztteam_showToast('Đã đặt lại trạng thái nhận diện cho Page', 'success');
      await refreshData();
    } catch (err: any) {
      ztteam_showToast(err.message, 'error');
    }
  };

  /** Giải phóng các job bị kẹt (PROCESSING hoặc FAILED) quay về PENDING */
  const handleResetStuckJobs = async () => {
    try {
      const res = await api.post('/facebook/pages/branding/queue-reset', { resetAll: false });
      ztteam_showToast(res.data?.message || 'Đã giải phóng các job bị kẹt quay lại hàng đợi', 'success');
      await refreshData();
    } catch (err: any) {
      ztteam_showToast(err.response?.data?.message || err.message, 'error');
    }
  };

  /** Hủy bỏ toàn bộ hàng đợi Branding */
  const handleClearAllQueue = async () => {
    const confirm = await ztteam_showConfirm(
      'Hủy toàn bộ hàng đợi',
      'Bạn có chắc chắn muốn hủy và xóa toàn bộ Fanpage đang chờ vẽ khỏi hàng đợi?'
    );
    if (!confirm) return;

    try {
      const res = await api.post('/facebook/pages/branding/queue-reset', { resetAll: true });
      ztteam_showToast(res.data?.message || 'Đã làm sạch toàn bộ hàng đợi', 'success');
      await refreshData();
    } catch (err: any) {
      ztteam_showToast(err.response?.data?.message || err.message, 'error');
    }
  };

  /** Thống kê nhanh theo Meta App & ID BM đang lọc */
  const stats = useMemo(() => {
    const total = scopedPages.length;
    const hasAvatar = scopedPages.filter(p => !!p.brandingAvatarUrl).length;
    const hasCover = scopedPages.filter(p => !!p.brandingCoverUrl).length;
    const hasAnyBranding = scopedPages.filter(p => !!p.brandingAvatarUrl || !!p.brandingCoverUrl).length;
    const hasBio = scopedPages.filter(p => !!(p.brandingBio || (p as any).branding_bio)).length;
    const missingBio = scopedPages.filter(p => !(p.brandingBio || (p as any).branding_bio)).length;
    const missingAny = scopedPages.filter(p => !p.brandingAvatarUrl || !p.brandingCoverUrl).length;
    return { total, hasAvatar, hasCover, hasAnyBranding, hasBio, missingBio, missingAny };
  }, [scopedPages]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/** HEADER CHÍNH */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-fb-surface-hover/50">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
            <span className="material-symbols-outlined text-2xl">palette</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Tạo Ảnh Bìa & Avatar Theo Chủ Đề (Muse.ai)
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono">
                MUSE RPA
              </span>
            </div>
            <p className="text-xs text-fb-text-muted mt-1">
              Hệ thống tự động hóa tạo & vẽ lại nhận diện thương hiệu chuẩn điện ảnh chia theo từng Meta App và ID Business Manager (BM), đồng bộ tên Fanpage mới nhất từ Facebook.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleSyncPageNamesFromFb}
            disabled={isSyncingNames}
            className="px-3 py-2 bg-cyan-500/15 border border-cyan-500/35 hover:bg-cyan-500/25 text-cyan-300 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-xs disabled:opacity-50"
            title="Lấy lại tên Fanpage mới nhất từ Facebook nếu bạn vừa đổi tên Page"
          >
            <span className={`material-symbols-outlined text-[16px] ${isSyncingNames ? 'animate-spin' : ''}`}>
              sync
            </span>
            <span>{isSyncingNames ? 'Đang đồng bộ tên...' : 'Đồng bộ tên Page từ FB'}</span>
          </button>

          <button
            onClick={refreshData}
            disabled={isRefreshing}
            className="px-3 py-2 bg-fb-surface border border-fb-surface-hover/70 hover:bg-fb-surface-hover text-slate-300 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            title="Tải lại dữ liệu"
          >
            <span className={`material-symbols-outlined text-[16px] ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`}>
              refresh
            </span>
            <span>{isRefreshing ? 'Đang tải...' : 'Làm mới'}</span>
          </button>

          <button
            onClick={() => navigate('/facebook')}
            className="px-4 py-2 bg-fb-surface-hover hover:bg-fb-surface-hover/80 text-fb-text font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Quay lại Fanpage</span>
          </button>
        </div>
      </div>

      {/** THẺ KPI THỐNG KÊ NHẬN DIỆN */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-fb-surface p-4 rounded-2xl border border-fb-surface-hover/50 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-fb-text-muted uppercase tracking-wider flex items-center justify-between">
            <span>Tổng Fanpage</span>
            <span className="material-symbols-outlined text-base text-slate-400">flag</span>
          </div>
          <div className="text-2xl font-black text-white">{stats.total}</div>
          <div className="text-[11px] text-slate-400">Đang hoạt động trên hệ thống</div>
        </div>

        <div className="bg-fb-surface p-4 rounded-2xl border border-fb-surface-hover/50 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center justify-between">
            <span>Đã Có Avatar</span>
            <span className="material-symbols-outlined text-base text-emerald-400">account_circle</span>
          </div>
          <div className="text-2xl font-black text-emerald-400">{stats.hasAvatar}</div>
          <div className="text-[11px] text-slate-400">Avatar thương hiệu chuẩn 1:1</div>
        </div>

        <div className="bg-fb-surface p-4 rounded-2xl border border-fb-surface-hover/50 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-teal-400 uppercase tracking-wider flex items-center justify-between">
            <span>Đã Có Ảnh Bìa</span>
            <span className="material-symbols-outlined text-base text-teal-400">panorama</span>
          </div>
          <div className="text-2xl font-black text-teal-400">{stats.hasCover}</div>
          <div className="text-[11px] text-slate-400">Cover banner 16:9 sắc nét</div>
        </div>

        <div className="bg-fb-surface p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
            <span>Chưa Có Nhận Diện</span>
            <span className="material-symbols-outlined text-base text-amber-400">warning</span>
          </div>
          <div className="text-2xl font-black text-amber-400">{stats.missingAny}</div>
          <div className="text-[11px] text-amber-300/80 font-medium">Thiếu Avatar hoặc Ảnh bìa</div>
        </div>
      </div>

      {/** THANH CHUYỂN TABS CHUẨN (GIỐNG FACEBOOK PAGE SETTINGS) */}
      <div className="flex border-b border-fb-surface-hover/50 space-x-1 sm:space-x-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab(1)}
          className={`px-5 py-3 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 rounded-t-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 1
              ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5 shadow-xs'
              : 'border-transparent text-fb-text-muted hover:text-fb-text hover:bg-fb-surface-hover/40'
          }`}
        >
          <span className="material-symbols-outlined text-lg">checklist</span>
          <span>1. Chọn Meta App & Fanpage</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
            activeTab === 1 ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-fb-surface-hover text-slate-400 border-white/5'
          }`}>
            {filteredPages.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab(2)}
          className={`px-5 py-3 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 rounded-t-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 2
              ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5 shadow-xs'
              : 'border-transparent text-fb-text-muted hover:text-fb-text hover:bg-fb-surface-hover/40'
          }`}
        >
          <span className="material-symbols-outlined text-lg">tune</span>
          <span>2. Tùy Chỉnh Prompt & Chủ Đề</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono">
            {THEME_PRESETS.find(t => t.id === selectedThemeId)?.name.slice(0, 10)}...
          </span>
        </button>

        <button
          onClick={() => setActiveTab(3)}
          className={`px-5 py-3 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 rounded-t-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 3
              ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5 shadow-xs'
              : 'border-transparent text-fb-text-muted hover:text-fb-text hover:bg-fb-surface-hover/40'
          }`}
        >
          <span className="material-symbols-outlined text-lg">view_carousel</span>
          <span>3. Hàng Đợi & Xem Trước Ảnh</span>
          {queueStatus?.queue?.totalActiveJobs > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
              {queueStatus.queue.totalActiveJobs} Đang chạy
            </span>
          )}
        </button>
      </div>

      {/** =========================================================================
       * TAB 1: CHỌN META APP, BM & BỘ LỌC FANPAGE
       * ========================================================================= */}
      {activeTab === 1 && (
        <div className="space-y-5 animate-in fade-in duration-200">
          {/** Khung Lọc: Meta App + ID BM + Search + Tình trạng */}
          <div className="bg-fb-surface rounded-2xl shadow-lg border border-fb-surface-hover/50 p-4 sm:p-5 space-y-4">
            {/** Hàng 1: Bộ lọc chia theo Meta App & ID Business Manager */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              {/** Chọn chia theo từng Meta App */}
              <div className="md:col-span-7 space-y-1.5">
                <label className="block text-xs font-bold text-fb-text flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-emerald-400">apps</span>
                  <span>Lọc chia theo Meta App:</span>
                </label>
                <CustomDropdown
                  value={selectedAppId}
                  onChange={val => {
                    setSelectedAppId(String(val));
                    setSelectedPageIds([]);
                  }}
                  options={metaAppDropdownOptions}
                  className="w-full"
                />
              </div>

              {/** Chọn theo từng ID BM */}
              <div className="md:col-span-5 space-y-1.5">
                <label className="block text-xs font-bold text-fb-text flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-fb-blue">corporate_fare</span>
                  <span>Lọc theo ID Business Manager (BM):</span>
                </label>
                <CustomDropdown
                  value={selectedBmId}
                  onChange={val => {
                    setSelectedBmId(String(val));
                    setSelectedAppId('all');
                    setSelectedPageIds([]);
                  }}
                  options={bmDropdownOptions}
                  className="w-full"
                />
              </div>
            </div>

            {/** Hàng 2: Ô Tìm Kiếm & Thao Tác Nhanh */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              {/** Ô Tìm Kiếm */}
              <div className="md:col-span-9 space-y-1.5">
                <label className="block text-xs font-bold text-fb-text-muted flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base">search</span>
                  <span>Tìm kiếm Fanpage / Meta App / ID BM:</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Nhập tên Fanpage, ID Page, tên/ID Meta App hoặc ID BM..."
                    className="w-full px-3.5 py-2 pl-9 bg-fb-surface-hover/30 border border-fb-surface-hover/60 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/60"
                  />
                  <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-slate-400 text-sm">
                    search
                  </span>
                </div>
              </div>

              {/** Nút Thao Tác Nhanh */}
              <div className="md:col-span-3 flex items-center gap-2">
                <button
                  onClick={handleToggleSelectAll}
                  className="flex-1 py-2 px-3 bg-fb-surface-hover/50 hover:bg-fb-surface-hover border border-fb-surface-hover/70 text-slate-200 text-xs font-bold rounded-xl transition-all cursor-pointer text-center"
                >
                  {filteredPages.length > 0 && filteredPages.every(p => selectedPageIds.includes(p.id))
                    ? 'Bỏ chọn tất cả'
                    : `Chọn tất cả (${filteredPages.length})`}
                </button>
              </div>
            </div>

            {/** Bộ Lọc Trạng Thái Nhận Diện (Pill Buttons) */}
            <div className="pt-3 border-t border-fb-surface-hover/40 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-fb-text-muted mr-1">Bộ lọc nhanh:</span>

              <button
                type="button"
                onClick={() => setFilterMode('missing_only')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterMode === 'missing_only'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-xs'
                    : 'bg-fb-surface-hover/20 border-slate-700/60 text-slate-400 hover:border-slate-500'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">warning</span>
                <span>Chưa có ảnh bìa hoặc avatar</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/30 text-amber-200">
                  {stats.missingAny}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterMode('has_branding')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterMode === 'has_branding'
                    ? 'bg-fb-blue/20 border-fb-blue text-blue-300 shadow-xs'
                    : 'bg-fb-surface-hover/20 border-slate-700/60 text-slate-400 hover:border-slate-500'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">autorenew</span>
                <span>Đã có ảnh (Vẽ lại)</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-blue-300 font-mono">
                  {stats.hasAnyBranding}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterMode('missing_cover')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterMode === 'missing_cover'
                    ? 'bg-teal-500/20 border-teal-500 text-teal-300 shadow-xs'
                    : 'bg-fb-surface-hover/20 border-slate-700/60 text-slate-400 hover:border-slate-500'
                }`}
              >
                <span>Chỉ thiếu Ảnh bìa</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300">
                  {stats.total - stats.hasCover}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterMode('missing_avatar')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterMode === 'missing_avatar'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-xs'
                    : 'bg-fb-surface-hover/20 border-slate-700/60 text-slate-400 hover:border-slate-500'
                }`}
              >
                <span>Chỉ thiếu Avatar</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300">
                  {stats.total - stats.hasAvatar}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterMode('missing_bio')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterMode === 'missing_bio'
                    ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-xs'
                    : 'bg-fb-surface-hover/20 border-slate-700/60 text-slate-400 hover:border-slate-500'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">badge</span>
                <span>Chưa có Bio / Mô tả</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-cyan-300 font-mono">
                  {stats.missingBio}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-xs'
                    : 'bg-fb-surface-hover/20 border-slate-700/60 text-slate-400 hover:border-slate-500'
                }`}
              >
                <span>Tất cả Fanpage ({stats.total})</span>
              </button>
            </div>
          </div>

          {/** Bảng Danh Sách Fanpage */}
          <div className="bg-fb-surface rounded-2xl shadow-lg border border-fb-surface-hover/50 overflow-hidden">
            <div className="p-3.5 bg-slate-800/60 border-b border-fb-surface-hover/60 flex items-center justify-between gap-2 flex-wrap text-xs text-slate-300">
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="checkbox"
                  checked={filteredPages.length > 0 && filteredPages.every(p => selectedPageIds.includes(p.id))}
                  onChange={handleToggleSelectAll}
                  className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900 cursor-pointer"
                />
                <span className="font-bold">Danh sách Fanpage ({filteredPages.length} Page phù hợp)</span>
                {selectedAppId !== 'all' && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono">
                    {selectedAppId === 'no_app'
                      ? 'Không có Meta App'
                      : `App: ${selectedMetaAppInfo?.appName || ''} (${selectedAppId.slice(4)})`}
                  </span>
                )}
                {selectedBmId !== 'all' && (
                  <span className="px-2 py-0.5 rounded-md bg-fb-blue/15 text-blue-300 border border-fb-blue/30 text-[10px] font-mono">
                    {selectedBmId === 'no_bm' ? 'Cá nhân / Không BM' : `ID BM: ${selectedBmId.slice(3)}`}
                  </span>
                )}
              </div>
              <div className="text-emerald-400 font-mono font-bold text-xs">
                Đã chọn: {selectedPageIds.length} Page
              </div>
            </div>

            <div className="divide-y divide-fb-surface-hover/40 max-h-[550px] overflow-y-auto">
              {filteredPages.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs space-y-1">
                  <span className="material-symbols-outlined text-3xl text-slate-500">filter_none</span>
                  <div>Không tìm thấy Fanpage nào phù hợp với bộ lọc hiện tại.</div>
                </div>
              ) : (
                filteredPages.map(page => {
                  const isSelected = selectedPageIds.includes(page.id);
                  const hasAvatar = !!page.brandingAvatarUrl;
                  const hasCover = !!page.brandingCoverUrl;
                  const pageBio = page.brandingBio || (page as any).branding_bio;

                  return (
                    <div
                      key={page.id}
                      onClick={() => handleToggleSelectPage(page.id)}
                      className={`p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected ? 'bg-emerald-500/10 hover:bg-emerald-500/15' : 'hover:bg-fb-surface-hover/30'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectPage(page.id)}
                          onClick={e => e.stopPropagation()}
                          className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900 cursor-pointer shrink-0"
                        />

                        {/** Avatar Thumbnail */}
                        <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-slate-800 border border-slate-700/60 shrink-0">
                          {page.avatar ? (
                            <img src={page.avatar} alt={page.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-500 font-bold text-xs">
                              {page.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          {hasAvatar && (
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border border-slate-900" title="Đã có Avatar tùy chỉnh" />
                          )}
                        </div>

                        {/** Thông tin Page */}
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-white text-xs sm:text-sm truncate flex items-center gap-2 flex-wrap">
                            <span className="truncate">{page.name}</span>
                            {(page.appName || page.appId) && (
                              <span
                                className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold shrink-0"
                                title={`Meta App: ${page.appName || 'Meta App'}${page.appId ? ` • App ID: ${page.appId}` : ''}${page.ownerName ? ` • System User: ${page.ownerName}` : ''}`}
                              >
                                App: {page.appName || page.appId}
                                {page.ownerName && page.ownerName !== page.appName ? ` (${page.ownerName})` : ''}
                              </span>
                            )}
                            {page.businessId && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-fb-blue/15 text-blue-300 border border-fb-blue/30 font-mono font-semibold shrink-0">
                                BM: {page.businessId}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className="font-mono">ID: {page.fb_page_id || page.id}</span>
                            {page.appId && (
                              <>
                                <span>•</span>
                                <span className="font-mono text-slate-400">App ID: {page.appId}</span>
                              </>
                            )}
                            <span>•</span>
                            <span className="text-emerald-400/90">{page.primarySourceWeb || 't9.goxo.us'}</span>
                          </div>
                        </div>
                      </div>

                      {/** Cột Trạng Thái Nhận Diện */}
                      <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                        {/** Trạng thái Avatar */}
                        {hasAvatar ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            <span className="material-symbols-outlined text-[12px]">check_circle</span>
                            Avatar 1:1
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                            <span className="material-symbols-outlined text-[12px]">hide_image</span>
                            Thiếu Avatar
                          </span>
                        )}

                        {/** Trạng thái Cover */}
                        {hasCover ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/15 text-teal-400 border border-teal-500/30">
                            <span className="material-symbols-outlined text-[12px]">check_circle</span>
                            Ảnh bìa 16:9
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                            <span className="material-symbols-outlined text-[12px]">panorama</span>
                            Thiếu Cover
                          </span>
                        )}

                        {/** Trạng thái Bio */}
                        {pageBio ? (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 max-w-[110px] truncate"
                            title={`Bio: "${pageBio}"`}
                          >
                            <span className="material-symbols-outlined text-[12px]">badge</span>
                            Bio OK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700/60">
                            Thiếu Bio
                          </span>
                        )}

                        {/** Nút Vẽ lại nhanh (cho Page đã có ảnh hoặc cần đổi tên vẽ lại) */}
                        {(hasAvatar || hasCover) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenRedrawModal([page]);
                            }}
                            className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[11px] font-bold rounded-lg flex items-center gap-1 transition-all cursor-pointer"
                            title="Vẽ lại Avatar & Ảnh bìa theo tên Page mới"
                          >
                            <span className="material-symbols-outlined text-[14px]">autorenew</span>
                            <span>Vẽ lại</span>
                          </button>
                        )}

                        {/** Nút Chuyển nhanh qua tab cấu hình */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPageIds([page.id]);
                            setActiveTab(2);
                          }}
                          className="p-1.5 hover:bg-fb-surface-hover rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                          title="Cấu hình Prompt cho Page này"
                        >
                          <span className="material-symbols-outlined text-sm">edit_note</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/** Footer Bảng */}
            <div className="p-3 bg-slate-900/40 border-t border-fb-surface-hover/50 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-400">
                Hiển thị <b className="text-white">{filteredPages.length}</b> Fanpage
                {selectedPageIds.length > 0 && (
                  <span className="ml-2 text-emerald-400 font-semibold">• Đang tích chọn {selectedPageIds.length} Page</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const targets = selectedPageIds.length > 0
                      ? activePages.filter(p => selectedPageIds.includes(p.id))
                      : filteredPages;
                    handleOpenRedrawModal(targets);
                  }}
                  disabled={selectedPageIds.length === 0 && filteredPages.length === 0}
                  className="px-3.5 py-2 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  title="Vẽ lại Avatar & Ảnh bìa mới theo tên Fanpage mới (tự đồng bộ tên từ Facebook)"
                >
                  <span className="material-symbols-outlined text-sm">autorenew</span>
                  <span>
                    Vẽ Lại Avatar & Banner ({selectedPageIds.length > 0 ? selectedPageIds.length : filteredPages.length} Page)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEnableAvatar(false);
                    setEnableCover(false);
                    setEnableBioDesc(true);
                    setActiveTab(2);
                  }}
                  className="px-3.5 py-2 bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Chuyển sang cấu hình và cập nhật riêng Tiểu sử & Mô tả (100% English, không tạo ảnh)"
                >
                  <span className="material-symbols-outlined text-sm">badge</span>
                  <span>Chỉ Cập Nhật Bio & Mô Tả</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab(2)}
                  className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <span>Tiếp tục sang bước 2: Tùy chỉnh Nhận diện</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/** =========================================================================
       * TAB 2: STUDIO TÙY CHỈNH PROMPT & CHỦ ĐỀ
       * ========================================================================= */}
      {activeTab === 2 && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/** Khung Chọn Tác Vụ Độc Lập: Avatar, Cover, Bio & Mô Tả */}
          <div className="bg-fb-surface rounded-2xl shadow-lg border border-fb-surface-hover/50 p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-fb-surface-hover/40">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-400 text-lg">checklist</span>
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Chọn Tác Vụ Cần Thực Hiện (Có Thể Chọn Riêng Biệt)
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Tích chọn các hạng mục bạn muốn thực hiện — có thể chọn riêng Bio/Mô tả mà không bắt buộc tạo Avatar
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              {/** Card 1: Avatar */}
              <label
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                  enableAvatar
                    ? 'bg-emerald-500/15 border-emerald-500 shadow-sm'
                    : 'bg-slate-900/40 border-slate-700/50 opacity-60 hover:opacity-90'
                }`}
              >
                <div className="pt-0.5">
                  <input
                    type="checkbox"
                    checked={enableAvatar}
                    onChange={e => setEnableAvatar(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900 cursor-pointer"
                  />
                </div>
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-white">
                    <span className="material-symbols-outlined text-sm text-emerald-400">account_circle</span>
                    <span>Tạo Avatar (1:1)</span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    Vẽ ảnh đại diện vuông 1024x1024 qua Muse.ai
                  </div>
                </div>
              </label>

              {/** Card 2: Cover */}
              <label
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                  enableCover
                    ? 'bg-teal-500/15 border-teal-500 shadow-sm'
                    : 'bg-slate-900/40 border-slate-700/50 opacity-60 hover:opacity-90'
                }`}
              >
                <div className="pt-0.5">
                  <input
                    type="checkbox"
                    checked={enableCover}
                    onChange={e => setEnableCover(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-500 focus:ring-teal-500 focus:ring-offset-slate-900 cursor-pointer"
                  />
                </div>
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-white">
                    <span className="material-symbols-outlined text-sm text-teal-400">panorama</span>
                    <span>Tạo Ảnh Bìa (16:9)</span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    Vẽ banner phong cảnh điện ảnh 16:9 qua Muse.ai
                  </div>
                </div>
              </label>

              {/** Card 3: Bio & Description */}
              <label
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                  enableBioDesc
                    ? 'bg-cyan-500/15 border-cyan-500 shadow-sm ring-1 ring-cyan-500/30'
                    : 'bg-slate-900/40 border-slate-700/50 opacity-60 hover:opacity-90'
                }`}
              >
                <div className="pt-0.5">
                  <input
                    type="checkbox"
                    checked={enableBioDesc}
                    onChange={e => setEnableBioDesc(e.target.checked)}
                    className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-500 focus:ring-offset-slate-900 cursor-pointer"
                  />
                </div>
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-cyan-300">
                    <span className="material-symbols-outlined text-sm text-cyan-400">badge</span>
                    <span>Tiểu Sử & Mô Tả (100% English)</span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    Cập nhật Bio & About qua Meta Graph API (không cần vẽ ảnh)
                  </div>
                </div>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/** Cột Trái: Chọn Preset & Tùy chỉnh Prompt */}
            <div className="lg:col-span-8 space-y-5">
              {/** Khối 1: Chọn Preset Chủ đề */}
              <div className="bg-fb-surface rounded-2xl shadow-lg border border-fb-surface-hover/50 p-5 space-y-3">
                <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base">style</span>
                  <span>1. Chọn Phong Cách & Chủ Đề Mẫu</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {THEME_PRESETS.map(preset => {
                    const isSelected = selectedThemeId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectThemePreset(preset.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-emerald-500/15 border-emerald-500 text-white font-bold shadow-md shadow-emerald-500/10'
                            : 'bg-fb-surface-hover/20 border-slate-700/60 text-slate-400 hover:border-slate-500'
                        }`}
                      >
                        <div className="text-xs font-bold text-white flex items-center justify-between">
                          <span>{preset.name}</span>
                          {isSelected && <span className="material-symbols-outlined text-sm text-emerald-400">check</span>}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {preset.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/** Khối 2: Prompt Avatar 1:1 */}
              <div className={`bg-fb-surface rounded-2xl shadow-lg border p-5 space-y-3 transition-all ${
                enableAvatar ? 'border-fb-surface-hover/50' : 'border-slate-800 opacity-60 bg-slate-900/20'
              }`}>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-base">account_circle</span>
                    <span>2. Prompt Ảnh Đại Diện (Avatar 1:1)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {!enableAvatar && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                        ĐÃ TẮT (Không tạo Avatar)
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-slate-400">Vuông 1024x1024</span>
                  </div>
                </div>
                {enableAvatar ? (
                  <>
                    <textarea
                      rows={4}
                      value={customAvatarPrompt}
                      onChange={e => setCustomAvatarPrompt(e.target.value)}
                      placeholder="Enter 1:1 square prompt in English for Avatar..."
                      className="w-full p-3.5 bg-slate-900/60 border border-slate-700/60 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono leading-relaxed"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <span>Biến mẫu:</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 font-mono">
                        {'{PAGE_NAME}'}
                      </span>
                      <span>= Tên Fanpage;</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-teal-400 font-mono">
                        {'{THEME}'}
                      </span>
                      <span>= Chủ đề</span>
                    </div>
                  </>
                ) : (
                  <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span>Đang tắt tạo Avatar cho đợt này. Page sẽ giữ nguyên ảnh đại diện hiện tại.</span>
                    <button
                      type="button"
                      onClick={() => setEnableAvatar(true)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30 font-bold text-[11px] cursor-pointer"
                    >
                      Bật lại
                    </button>
                  </div>
                )}
              </div>

              {/** Khối 3: Prompt Cover 16:9 */}
              <div className={`bg-fb-surface rounded-2xl shadow-lg border p-5 space-y-3 transition-all ${
                enableCover ? 'border-fb-surface-hover/50' : 'border-slate-800 opacity-60 bg-slate-900/20'
              }`}>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-base">panorama</span>
                    <span>3. Prompt Ảnh Bìa Fanpage (Cover 16:9)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {!enableCover && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                        ĐÃ TẮT (Không tạo Cover)
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-slate-400">Cinematic Banner 16:9</span>
                  </div>
                </div>
                {enableCover ? (
                  <>
                    <textarea
                      rows={4}
                      value={customCoverPrompt}
                      onChange={e => setCustomCoverPrompt(e.target.value)}
                      placeholder="Enter 16:9 widescreen prompt in English for Cover..."
                      className="w-full p-3.5 bg-slate-900/60 border border-slate-700/60 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 font-mono leading-relaxed"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <span>Biến mẫu:</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 font-mono">
                        {'{PAGE_NAME}'}
                      </span>
                      <span>= Tên Fanpage;</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-teal-400 font-mono">
                        {'{THEME}'}
                      </span>
                      <span>= Chủ đề</span>
                    </div>
                  </>
                ) : (
                  <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span>Đang tắt tạo Ảnh bìa cho đợt này. Page sẽ giữ nguyên ảnh bìa hiện tại.</span>
                    <button
                      type="button"
                      onClick={() => setEnableCover(true)}
                      className="px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-400 hover:bg-teal-500/25 border border-teal-500/30 font-bold text-[11px] cursor-pointer"
                    >
                      Bật lại
                    </button>
                  </div>
                )}
              </div>

              {/** Khối 4: Tiểu Sử & Mô Tả Fanpage (Bio / Description) - 100% ENGLISH */}
              <div className={`bg-fb-surface rounded-2xl shadow-lg border p-5 space-y-4 transition-all ${
                enableBioDesc
                  ? 'border-cyan-500/50 shadow-cyan-500/5 ring-1 ring-cyan-500/20'
                  : 'border-slate-800 opacity-60 bg-slate-900/20'
              }`}>
                <div className="flex items-center justify-between pb-2 border-b border-fb-surface-hover/40">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-base text-cyan-400">badge</span>
                    <label className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                      4. Tiểu Sử & Mô Tả Fanpage (100% English)
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-mono">
                      100% ENGLISH
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                      META GRAPH API
                    </span>
                  </div>
                </div>

                {enableBioDesc ? (
                  <div className="space-y-3">
                    {/** Ô nhập Bio ngắn */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-white flex items-center gap-1">
                          <span>Tiểu sử ngắn (Bio Mobile - 100% English):</span>
                        </label>
                        <span className="text-[10px] text-slate-400">Tối đa 101 ký tự • Dưới tên Page</span>
                      </div>
                      <input
                        type="text"
                        maxLength={101}
                        value={customBioTemplate}
                        onChange={e => setCustomBioTemplate(e.target.value)}
                        placeholder="{PAGE_NAME} — Heartfelt human stories & inspiring life journeys."
                        className="w-full p-3 bg-slate-900/60 border border-slate-700/60 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-medium"
                      />
                      <div className="flex justify-between text-[10px] text-slate-500">
                        <span>Biến: {'{PAGE_NAME}'} sẽ được thay bằng tên Page khi gửi lên Facebook</span>
                        <span className={customBioTemplate.length > 101 ? 'text-amber-400 font-bold' : 'text-slate-400'}>
                          {customBioTemplate.length}/101 ký tự
                        </span>
                      </div>
                    </div>

                    {/** Ô nhập Mô tả chi tiết */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-white flex items-center gap-1">
                          <span>Mô tả chi tiết (About / Description - 100% English):</span>
                        </label>
                        <span className="text-[10px] text-slate-400">Giới thiệu sứ mệnh & nội dung Page</span>
                      </div>
                      <textarea
                        rows={3}
                        value={customDescTemplate}
                        onChange={e => setCustomDescTemplate(e.target.value)}
                        placeholder="Welcome to {PAGE_NAME}. Discover emotional life stories, heartwarming human experiences..."
                        className="w-full p-3 bg-slate-900/60 border border-slate-700/60 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 leading-relaxed font-normal"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 pt-1">
                      <span>Biến tự động điền:</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-400 font-mono">
                        {'{PAGE_NAME}'}
                      </span>
                      <span>= Tên Page;</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-teal-400 font-mono">
                        {'{THEME}'}
                      </span>
                      <span>= Chủ đề</span>
                    </div>

                    {/** Nút Thao Tác Trực Tiếp Cập Nhật Mô Tả & Bio */}
                    <div className="pt-3 border-t border-fb-surface-hover/40 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-[11px] text-slate-400">
                        Áp dụng cho <b className="text-cyan-300 font-bold">{targetPagesForExecution.length}</b> Fanpage (Meta Graph API)
                      </div>
                      <button
                        type="button"
                        onClick={handleBulkApplyDescriptionsOnly}
                        disabled={isSubmittingBioOnly || targetPagesForExecution.length === 0}
                        className="px-4 py-2 bg-gradient-to-r from-cyan-600 via-fb-blue to-blue-600 hover:opacity-90 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isSubmittingBioOnly ? (
                          <span className="material-symbols-outlined animate-spin text-sm">sync</span>
                        ) : (
                          <span className="material-symbols-outlined text-sm">send</span>
                        )}
                        <span>
                          {isSubmittingBioOnly
                            ? 'Đang gửi lên Facebook...'
                            : `⚡ Cập Nhật Tiểu Sử & Mô Tả Ngay (${targetPagesForExecution.length} Page)`}
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span>Đang tắt cập nhật Bio & Mô tả cho đợt này. Page sẽ giữ nguyên thông tin hiện có.</span>
                    <button
                      type="button"
                      onClick={() => setEnableBioDesc(true)}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-400 hover:bg-cyan-500/25 border border-cyan-500/30 font-bold text-[11px] cursor-pointer"
                    >
                      Bật lại
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/** Cột Phải: Cấu hình Thực thi & Nút Hành Động */}
            <div className="lg:col-span-4 space-y-5">
              <div className="bg-fb-surface rounded-2xl shadow-lg border border-fb-surface-hover/50 p-5 space-y-4">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-fb-surface-hover/40">
                  <span className="material-symbols-outlined text-base text-emerald-400">tune</span>
                  <span>Tùy Chọn Thực Thi</span>
                </h3>

                {/** Tóm tắt các tác vụ đang chọn */}
                <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-slate-300">Tác vụ đang chọn:</div>
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">1. Avatar 1:1:</span>
                      {enableAvatar ? (
                        <span className="text-emerald-400 font-bold">BẬT (Muse.ai)</span>
                      ) : (
                        <span className="text-slate-500">TẮT</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">2. Ảnh bìa 16:9:</span>
                      {enableCover ? (
                        <span className="text-teal-400 font-bold">BẬT (Muse.ai)</span>
                      ) : (
                        <span className="text-slate-500">TẮT</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">3. Bio & Mô tả:</span>
                      {enableBioDesc ? (
                        <span className="text-cyan-400 font-bold">BẬT (Meta API)</span>
                      ) : (
                        <span className="text-slate-500">TẮT</span>
                      )}
                    </div>
                  </div>
                </div>

                {/** Switch 1: Tự động cập nhật ảnh lên Facebook khi vẽ xong */}
                {(enableAvatar || enableCover) && (
                  <div className="pt-1 flex items-center justify-between">
                    <div className="space-y-0.5 pr-2">
                      <div className="text-xs font-bold text-white">Tự động gắn lên Facebook</div>
                      <div className="text-[10px] text-slate-400">Gắn ảnh ngay sau khi Muse render xong qua Meta API (cờ ẩn).</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAutoApplyFacebook(!autoApplyFacebook)}
                      className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                        autoApplyFacebook ? 'bg-emerald-500' : 'bg-black/30 shadow-inner border border-white/5'
                      }`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${autoApplyFacebook ? 'translate-x-5' : 'translate-x-1'}`} />
                    </button>
                  </div>
                )}

                {/** Switch 2: Chèn tên Fanpage vào Artwork */}
                {(enableAvatar || enableCover) && (
                  <div className="pt-1 flex items-center justify-between">
                    <div className="space-y-0.5 pr-2">
                      <div className="text-xs font-bold text-white">Chèn Tên Typography</div>
                      <div className="text-[10px] text-slate-400">Yêu cầu Muse vẽ tên Fanpage dạng chữ nổi bật vào ảnh.</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIncludePageNameText(!includePageNameText)}
                      className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                        includePageNameText ? 'bg-emerald-500' : 'bg-black/30 shadow-inner border border-white/5'
                      }`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${includePageNameText ? 'translate-x-5' : 'translate-x-1'}`} />
                    </button>
                  </div>
                )}

                {/** Switch 3: Tự động đồng bộ tên Page mới từ Facebook trước khi vẽ */}
                {(enableAvatar || enableCover) && (
                  <div className="pt-1 flex items-center justify-between">
                    <div className="space-y-0.5 pr-2">
                      <div className="text-xs font-bold text-white">Đồng bộ tên Page từ Facebook</div>
                      <div className="text-[10px] text-slate-400">Tự lấy tên mới nhất từ FB trước khi vẽ (nếu bạn vừa đổi tên Page).</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSyncNameBeforeDraw(!syncNameBeforeDraw)}
                      className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                        syncNameBeforeDraw ? 'bg-emerald-500' : 'bg-black/30 shadow-inner border border-white/5'
                      }`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${syncNameBeforeDraw ? 'translate-x-5' : 'translate-x-1'}`} />
                    </button>
                  </div>
                )}

                {/** Tóm tắt phạm vi */}
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-1.5 text-xs text-emerald-300">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Phạm vi áp dụng:</span>
                  </div>
                  <div>
                    {selectedPageIds.length > 0
                      ? `Đang chọn ${selectedPageIds.length} Fanpage cụ thể.`
                      : `Áp dụng cho ${targetPagesForExecution.length} Fanpage theo bộ lọc hiện tại.`}
                  </div>
                  {targetPagesForExecution.some(p => !!p.brandingAvatarUrl || !!p.brandingCoverUrl) && (
                    <div className="text-[11px] text-amber-300 pt-1 border-t border-emerald-500/20 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[13px]">autorenew</span>
                      <span>Chế độ vẽ lại: Sẽ tạo mới và ghi đè Avatar/Ảnh bìa cũ.</span>
                    </div>
                  )}
                </div>

                {/** Nút Bắt Đầu Thực Thi Chính */}
                {(!enableAvatar && !enableCover && !enableBioDesc) ? (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs text-center font-bold">
                    Vui lòng chọn ít nhất 1 tác vụ (Avatar, Ảnh Bìa hoặc Tiểu sử & Mô tả)
                  </div>
                ) : (!enableAvatar && !enableCover && enableBioDesc) ? (
                  /** Chỉ cập nhật Bio & Mô tả: Nút chạy trực tiếp qua Meta API không cần qua hàng đợi Muse */
                  <button
                    type="button"
                    onClick={handleBulkApplyDescriptionsOnly}
                    disabled={isSubmittingBioOnly || targetPagesForExecution.length === 0}
                    className="w-full py-3 bg-gradient-to-r from-cyan-600 via-fb-blue to-blue-600 hover:opacity-90 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingBioOnly ? (
                      <span className="material-symbols-outlined animate-spin text-sm">sync</span>
                    ) : (
                      <span className="material-symbols-outlined text-sm">send</span>
                    )}
                    <span>
                      {isSubmittingBioOnly
                        ? 'Đang cập nhật lên Facebook...'
                        : `⚡ Cập Nhật Tiểu Sử & Mô Tả Cho ${targetPagesForExecution.length} Page (Meta API)`}
                    </span>
                  </button>
                ) : (
                  /** Có tạo Avatar hoặc Cover: Nút đưa vào hàng đợi Muse */
                  <button
                    type="button"
                    onClick={handleQueueBrandingSubmit}
                    disabled={isSubmittingQueue || targetPagesForExecution.length === 0}
                    className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingQueue ? (
                      <span className="material-symbols-outlined animate-spin text-sm">sync</span>
                    ) : (
                      <span className="material-symbols-outlined text-sm">rocket_launch</span>
                    )}
                    <span>
                      {isSubmittingQueue
                        ? 'Đang gửi vào hàng đợi...'
                        : `Đưa ${targetPagesForExecution.length} Page Vào Hàng Đợi Muse ${enableBioDesc ? '(& Cập nhật Bio)' : ''}`}
                    </span>
                  </button>
                )}

                {/** Nút Cập nhật riêng Mô tả & Tiểu sử trực tiếp qua Meta API (luôn có sẵn) */}
                <div className="pt-2 border-t border-fb-surface-hover/40 space-y-2">
                  <div className="text-[11px] text-slate-400">
                    Cập nhật nhanh Tiểu sử & Mô tả (100% English) qua Meta Graph API:
                  </div>
                  <button
                    type="button"
                    onClick={handleBulkApplyDescriptionsOnly}
                    disabled={isSubmittingBioOnly || targetPagesForExecution.length === 0}
                    className="w-full py-2.5 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingBioOnly ? (
                      <span className="material-symbols-outlined animate-spin text-sm">sync</span>
                    ) : (
                      <span className="material-symbols-outlined text-sm">badge</span>
                    )}
                    <span>
                      {isSubmittingBioOnly
                        ? 'Đang cập nhật lên Facebook...'
                        : `⚡ Cập Nhật Riêng Mô Tả & Bio (${targetPagesForExecution.length} Page)`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/** =========================================================================
       * TAB 3: HÀNG ĐỢI & THƯ VIỆN ẢNH ĐÃ TẠO (LIVE STATUS & MOCKUP)
       * ========================================================================= */}
      {activeTab === 3 && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/** Khung Trạng Thái Worker & Hàng Đợi */}
          <div className="bg-fb-surface rounded-2xl shadow-lg border border-fb-surface-hover/50 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-fb-surface-hover/40">
              <div className="flex items-center gap-2.5">
                <span className={`p-2 rounded-xl border ${
                  queueStatus?.worker?.online
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-red-500/15 text-red-400 border-red-500/30'
                }`}>
                  <span className="material-symbols-outlined text-lg">smart_toy</span>
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white">Trạng Thái Muse Worker (Chrome RPA)</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Worker chạy trên máy tính kết nối cổng Chrome Remote Debugging 9245.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {queueStatus?.worker?.online ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>🟢 Worker Trực Tuyến ({queueStatus.worker.workerName || 'Port 9245'})</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-500/15 text-red-400 border border-red-500/30 font-mono">
                    <span className="w-2 h-2 rounded-full bg-red-400" />
                    <span>🔴 Worker Chưa Kết Nối (Offline)</span>
                  </span>
                )}
              </div>
            </div>

            {/** Hướng dẫn kích hoạt Worker khi Offline */}
            {!queueStatus?.worker?.online && (
              <div className="p-3.5 rounded-xl bg-slate-900/60 border border-amber-500/30 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                  <span className="material-symbols-outlined text-sm">info</span>
                  <span>Hướng dẫn kích hoạt Muse Worker để vẽ ảnh Fanpage:</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                  <div className="p-2.5 rounded-lg bg-slate-950/60 border border-white/5 space-y-1">
                    <div className="font-bold text-emerald-400 flex items-center gap-1">
                      <span>Bước 1: Mở Chrome Debugging</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Chạy file <code className="text-white bg-slate-800 px-1 py-0.5 rounded font-mono">start_chrome_branding_muse.bat</code> và đăng nhập tài khoản Muse.ai trên trình duyệt vừa mở.
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/60 border border-white/5 space-y-1">
                    <div className="font-bold text-teal-400 flex items-center gap-1">
                      <span>Bước 2: Bật Worker Vẽ Ảnh</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Chạy file <code className="text-white bg-slate-800 px-1 py-0.5 rounded font-mono">start_muse_branding_worker.bat</code>, worker sẽ tự động kết nối và vẽ tuần tự các page trong hàng đợi.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/** Thống kê chi tiết Queue */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-700/60 text-center">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Chờ xử lý (Pending)</div>
                <div className="text-xl font-bold text-amber-400 mt-0.5">
                  {queueStatus?.queue?.pending || 0}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-700/60 text-center">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Đang vẽ (Processing)</div>
                <div className="text-xl font-bold text-cyan-400 mt-0.5">
                  {queueStatus?.queue?.processing || 0}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-700/60 text-center">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Đã hoàn thành</div>
                <div className="text-xl font-bold text-emerald-400 mt-0.5">
                  {queueStatus?.queue?.completed || 0}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-700/60 text-center">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Lỗi (Failed)</div>
                <div className="text-xl font-bold text-red-400 mt-0.5">
                  {queueStatus?.queue?.failed || 0}
                </div>
              </div>
            </div>

            {/** Thanh Nút Điều Khiển Hàng Đợi */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-fb-surface-hover/30">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm text-slate-500">sync_saved_locally</span>
                <span>Tự động cập nhật mỗi 10 giây</span>
              </div>

              <div className="flex items-center gap-2">
                {((queueStatus?.queue?.processing || 0) > 0 || (queueStatus?.queue?.failed || 0) > 0) && (
                  <button
                    type="button"
                    onClick={handleResetStuckJobs}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                    title="Đưa các Page đang bị kẹt hoặc lỗi quay lại danh sách chờ"
                  >
                    <span className="material-symbols-outlined text-sm">lock_open</span>
                    <span>Giải phóng Job kẹt ({((queueStatus?.queue?.processing || 0) + (queueStatus?.queue?.failed || 0))} Page)</span>
                  </button>
                )}

                {(queueStatus?.queue?.totalActiveJobs || 0) > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllQueue}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-red-950/40 border border-slate-700 hover:border-red-500/40 text-slate-300 hover:text-red-400 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                    title="Xóa toàn bộ Fanpage đang chờ vẽ khỏi hàng đợi"
                  >
                    <span className="material-symbols-outlined text-sm">delete_sweep</span>
                    <span>Hủy hàng đợi</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={refreshData}
                  disabled={isRefreshing}
                  className="px-3 py-1.5 rounded-xl bg-fb-surface-hover hover:bg-fb-surface-hover/80 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <span className={`material-symbols-outlined text-sm ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`}>
                    refresh
                  </span>
                  <span>Làm mới</span>
                </button>
              </div>
            </div>
          </div>

          {/** Lưới Xem Trước Mockup Fanpage Facebook Chuẩn Thực Tế */}
          <div className="space-y-4">
            <div className="bg-fb-surface rounded-2xl shadow-lg border border-fb-surface-hover/50 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-emerald-400">preview</span>
                  <span>Thư Viện Nhận Diện Fanpage ({tab3FilteredPages.length} Page)</span>
                </h3>
                <button
                  type="button"
                  onClick={() => handleOpenRedrawModal(tab3FilteredPages)}
                  disabled={tab3FilteredPages.length === 0}
                  className="px-3.5 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  title="Vẽ lại Avatar & Ảnh bìa cho toàn bộ các Page đang hiển thị theo bộ lọc Meta App / ID BM"
                >
                  <span className="material-symbols-outlined text-sm">autorenew</span>
                  <span>Vẽ Lại Tất Cả Đang Lọc ({tab3FilteredPages.length} Page)</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-7">
                  <CustomDropdown
                    value={selectedAppId}
                    onChange={val => {
                      setSelectedAppId(String(val));
                      setSelectedPageIds([]);
                    }}
                    options={metaAppDropdownOptions}
                    className="w-full"
                  />
                </div>
                <div className="md:col-span-5">
                  <CustomDropdown
                    value={selectedBmId}
                    onChange={val => {
                      setSelectedBmId(String(val));
                      setSelectedAppId('all');
                      setSelectedPageIds([]);
                    }}
                    options={bmDropdownOptions}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-7 relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên Page, ID Page, tên/ID Meta App hoặc ID BM..."
                    className="w-full px-3.5 py-1.5 pl-9 bg-fb-surface-hover/30 border border-fb-surface-hover/60 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/60"
                  />
                  <span className="material-symbols-outlined absolute left-2.5 top-2 text-slate-400 text-sm">
                    search
                  </span>
                </div>
                <div className="md:col-span-5 flex items-center gap-1.5 flex-wrap justify-end">
                  {([
                    { id: 'all', label: 'Tất cả' },
                    { id: 'has_branding', label: 'Đã có ảnh' },
                    { id: 'missing', label: 'Thiếu ảnh' },
                    { id: 'in_queue', label: 'Hàng đợi' },
                  ] as const).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTab3FilterMode(opt.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        tab3FilterMode === opt.id
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                          : 'bg-fb-surface-hover/20 border-slate-700/60 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {tab3FilteredPages.length === 0 ? (
              <div className="bg-fb-surface rounded-2xl border border-fb-surface-hover/50 p-10 text-center text-slate-400 text-xs space-y-1.5">
                <span className="material-symbols-outlined text-3xl text-slate-500">filter_none</span>
                <div>Không có Fanpage nào phù hợp với bộ lọc Meta App / ID BM / tìm kiếm hiện tại.</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {tab3FilteredPages.map(page => {
                  const hasAvatar = !!page.brandingAvatarUrl;
                  const hasCover = !!page.brandingCoverUrl;
                  const isApplying = isApplyingFacebook === page.id;

                  return (
                    <div
                      key={page.id}
                      className="bg-fb-surface rounded-2xl border border-fb-surface-hover/60 overflow-hidden shadow-lg flex flex-col justify-between transition-all hover:border-slate-600"
                    >
                      <div>
                        {/** Khung Mockup Cover Banner 16:9 */}
                        <div className="relative aspect-video bg-slate-900 overflow-hidden border-b border-fb-surface-hover/40">
                          {page.brandingCoverUrl ? (
                            <img
                              src={page.brandingCoverUrl}
                              alt="Cover"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 text-xs p-4 text-center">
                              <span className="material-symbols-outlined text-3xl mb-1 text-slate-600">panorama</span>
                              <span>Chưa có ảnh bìa tùy chỉnh</span>
                              <span className="text-[10px] text-slate-600 mt-0.5">Sẵn sàng để Muse vẽ</span>
                            </div>
                          )}

                          {/** Badge Meta App & ID BM nổi góc phải */}
                          <div className="absolute top-2 right-2 flex items-center gap-1 max-w-[90%] flex-wrap justify-end">
                            {(page.appName || page.appId) && (
                              <span
                                className="px-2 py-0.5 rounded-md bg-slate-950/85 backdrop-blur-md text-emerald-300 text-[10px] font-bold border border-emerald-500/40 truncate max-w-[190px]"
                                title={`Meta App: ${page.appName || 'Meta App'}${page.appId ? ` • App ID: ${page.appId}` : ''}${page.ownerName ? ` • System User: ${page.ownerName}` : ''}`}
                              >
                                App: {page.appName || page.appId}
                              </span>
                            )}
                            {page.businessId && (
                              <span className="px-2 py-0.5 rounded-md bg-slate-950/85 backdrop-blur-md text-blue-300 text-[10px] font-mono font-bold border border-fb-blue/40">
                                BM: {page.businessId}
                              </span>
                            )}
                          </div>

                          {/** Avatar 1:1 đè góc dưới trái */}
                          <div className="absolute -bottom-4 left-4 w-14 h-14 rounded-full border-3 border-fb-surface overflow-hidden bg-slate-800 shadow-xl">
                            {page.brandingAvatarUrl || page.avatar ? (
                              <img
                                src={page.brandingAvatarUrl || page.avatar}
                                alt="Avatar"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold text-sm">
                                {page.name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                          </div>
                        </div>

                        {/** Thông tin Fanpage bên dưới */}
                        <div className="pt-6 p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-bold text-white text-sm truncate" title={page.name}>
                              {page.name}
                            </h4>
                            {page.brandingStatus === 'PENDING' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                                Chờ Muse vẽ
                              </span>
                            )}
                            {page.brandingStatus === 'PROCESSING' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shrink-0 animate-pulse">
                                Đang vẽ...
                              </span>
                            )}
                            {page.brandingStatus === 'COMPLETED' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                                Đã hoàn thành
                              </span>
                            )}
                            {page.brandingStatus === 'FAILED' && (
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/15 text-red-400 border border-red-500/30 shrink-0"
                                title={page.brandingError || 'Vẽ ảnh thất bại'}
                              >
                                Lỗi
                              </span>
                            )}
                          </div>

                          {/** Dòng Bio xem trước theo chuẩn Facebook */}
                          {page.brandingBio ? (
                            <p className="text-[11px] text-slate-300 italic line-clamp-2 bg-slate-900/50 p-2 rounded-lg border border-slate-700/40">
                              "{page.brandingBio}"
                            </p>
                          ) : (
                            <p className="text-[10px] text-slate-500 italic">
                              Chưa cài đặt tiểu sử theo chủ đề
                            </p>
                          )}

                          <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
                            <span className="font-mono">ID: {page.fb_page_id || page.id}</span>
                            <span className="text-emerald-400/90 font-medium">{page.primarySourceWeb || 't9.goxo.us'}</span>
                          </div>
                        </div>
                      </div>

                      {/** Thanh Thao Tác Dưới Cùng */}
                      <div className="p-3 bg-slate-900/30 border-t border-fb-surface-hover/40 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {page.brandingCoverUrl && (
                            <a
                              href={page.brandingCoverUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 hover:bg-fb-surface-hover rounded-lg text-slate-400 hover:text-white transition-colors"
                              title="Xem Ảnh Bìa gốc"
                            >
                              <span className="material-symbols-outlined text-sm">open_in_new</span>
                            </a>
                          )}
                          {page.brandingStatus && page.brandingStatus !== 'NONE' && (
                            <button
                              type="button"
                              onClick={() => handleResetJob(page.id)}
                              className="p-1.5 hover:bg-fb-surface-hover rounded-lg text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                              title="Reset trạng thái job"
                            >
                              <span className="material-symbols-outlined text-sm">restart_alt</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenRedrawModal([page])}
                            className="px-2.5 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold rounded-xl flex items-center gap-1 transition-all cursor-pointer"
                            title="Vẽ lại Avatar & Ảnh bìa mới theo tên Fanpage mới"
                          >
                            <span className="material-symbols-outlined text-sm">autorenew</span>
                            <span>Vẽ lại</span>
                          </button>

                          {(hasAvatar || hasCover || !!(page.brandingBio || (page as any).branding_bio)) ? (
                            <button
                              type="button"
                              onClick={() => handleApplySinglePageFacebook(page)}
                              disabled={isApplying}
                              className="px-2.5 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 text-xs font-bold rounded-xl flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-sm">
                                {isApplying ? 'sync' : 'publish'}
                              </span>
                              <span>{isApplying ? 'Đang gắn...' : 'Gắn FB'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPageIds([page.id]);
                                setActiveTab(2);
                              }}
                              className="px-2.5 py-1.5 bg-fb-surface-hover hover:bg-fb-surface-hover/80 text-fb-text text-xs font-bold rounded-xl transition-colors cursor-pointer"
                            >
                              Cấu hình
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/** =========================================================================
       * MODAL VẼ LẠI AVATAR & BANNER (KHI ĐÃ ĐỔI TÊN PAGE HOẶC MUỐN LÀM MỚI)
       * ========================================================================= */}
      {redrawTargetPages && redrawTargetPages.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isSubmittingRedraw && setRedrawTargetPages(null)}
        >
          <div
            className="bg-fb-surface border border-fb-surface-hover rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/** Header Modal */}
            <div className="p-4 sm:p-5 border-b border-fb-surface-hover/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-300 shrink-0">
                  <span className="material-symbols-outlined text-xl">autorenew</span>
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white">
                    Vẽ Lại Avatar & Ảnh Bìa ({redrawTargetPages.length} Fanpage)
                  </h3>
                  <p className="text-[11px] text-fb-text-muted mt-0.5">
                    Tự động đồng bộ tên Fanpage mới nhất từ Facebook và đưa vào hàng đợi Muse để vẽ lại bộ nhận diện mới.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isSubmittingRedraw && setRedrawTargetPages(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-fb-surface-hover transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {/** Body Modal */}
            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto custom-scrollbar">
              {/** Danh sách Page sẽ vẽ lại */}
              <div className="p-3 rounded-xl bg-slate-900/50 border border-fb-surface-hover/60 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                  <span className="font-bold text-slate-300">
                    Fanpage áp dụng ({redrawTargetPages.length}):
                  </span>
                  {redrawTargetPages.length === 1 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(redrawTargetPages[0].appName || redrawTargetPages[0].appId) && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono">
                          App: {redrawTargetPages[0].appName || redrawTargetPages[0].appId}
                        </span>
                      )}
                      {redrawTargetPages[0].businessId && (
                        <span className="px-2 py-0.5 rounded bg-fb-blue/15 text-blue-300 border border-fb-blue/30 text-[10px] font-mono">
                          ID BM: {redrawTargetPages[0].businessId}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {redrawTargetPages.map(p => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-fb-surface-hover/50 border border-fb-surface-hover text-xs text-white font-semibold"
                    >
                      <span className="truncate max-w-[200px]">{p.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({p.fb_page_id || p.id})</span>
                    </span>
                  ))}
                </div>
              </div>

              {/** Chọn hạng mục vẽ lại + Tùy chọn Switch chuẩn FacebookPageSettings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-900/40 border border-fb-surface-hover/60 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">Vẽ lại Avatar (1:1)</div>
                    <div className="text-[10px] text-slate-400">Ghi đè ảnh đại diện vuông 1024x1024</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRedrawAvatar(!redrawAvatar)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                      redrawAvatar ? 'bg-emerald-500' : 'bg-black/30 shadow-inner border border-white/5'
                    }`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${redrawAvatar ? 'translate-x-5' : 'translate-x-1'}`} />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/40 border border-fb-surface-hover/60 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">Vẽ lại Ảnh bìa (16:9)</div>
                    <div className="text-[10px] text-slate-400">Ghi đè banner ngang điện ảnh 16:9</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRedrawCover(!redrawCover)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                      redrawCover ? 'bg-emerald-500' : 'bg-black/30 shadow-inner border border-white/5'
                    }`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${redrawCover ? 'translate-x-5' : 'translate-x-1'}`} />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/40 border border-cyan-500/30 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-cyan-300">Đồng bộ tên mới từ FB</div>
                    <div className="text-[10px] text-slate-400">Lấy tên Page mới nhất trước khi vẽ</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRedrawSyncName(!redrawSyncName)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                      redrawSyncName ? 'bg-emerald-500' : 'bg-black/30 shadow-inner border border-white/5'
                    }`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${redrawSyncName ? 'translate-x-5' : 'translate-x-1'}`} />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/40 border border-fb-surface-hover/60 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">Tự động gắn lên Facebook</div>
                    <div className="text-[10px] text-slate-400">Cập nhật ngay lên FB khi Muse vẽ xong</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRedrawAutoApply(!redrawAutoApply)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                      redrawAutoApply ? 'bg-emerald-500' : 'bg-black/30 shadow-inner border border-white/5'
                    }`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${redrawAutoApply ? 'translate-x-5' : 'translate-x-1'}`} />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/40 border border-fb-surface-hover/60 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">Cập nhật lại Bio & Mô tả</div>
                    <div className="text-[10px] text-slate-400">Đổi tên Page trong Bio/About (English)</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRedrawBioDesc(!redrawBioDesc)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                      redrawBioDesc ? 'bg-emerald-500' : 'bg-black/30 shadow-inner border border-white/5'
                    }`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${redrawBioDesc ? 'translate-x-5' : 'translate-x-1'}`} />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/40 border border-fb-surface-hover/60 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">Chèn Tên Typography</div>
                    <div className="text-[10px] text-slate-400">Vẽ nổi tên Fanpage mới vào Artwork</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRedrawIncludeNameText(!redrawIncludeNameText)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 cursor-pointer ${
                      redrawIncludeNameText ? 'bg-emerald-500' : 'bg-black/30 shadow-inner border border-white/5'
                    }`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${redrawIncludeNameText ? 'translate-x-5' : 'translate-x-1'}`} />
                  </button>
                </div>
              </div>

              {/** Chọn Chủ Đề Mẫu */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-fb-text-muted uppercase">
                  Chủ đề & Phong cách vẽ lại:
                </label>
                <CustomDropdown
                  value={redrawThemeId}
                  onChange={val => handleSelectRedrawTheme(String(val))}
                  options={THEME_PRESETS.map(t => ({ value: t.id, label: t.name }))}
                  className="w-full"
                />
              </div>

              {/** Prompt Avatar & Cover */}
              {redrawAvatar && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-emerald-400">
                    Prompt Vẽ Lại Avatar (1:1) — Biến {'{PAGE_NAME}'} sẽ tự điền tên mới:
                  </label>
                  <textarea
                    rows={3}
                    value={redrawAvatarPrompt}
                    onChange={e => setRedrawAvatarPrompt(e.target.value)}
                    className="w-full p-3 bg-slate-900/60 border border-slate-700/60 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono leading-relaxed"
                  />
                </div>
              )}

              {redrawCover && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-teal-400">
                    Prompt Vẽ Lại Ảnh Bìa / Banner (16:9) — Biến {'{PAGE_NAME}'} sẽ tự điền tên mới:
                  </label>
                  <textarea
                    rows={3}
                    value={redrawCoverPrompt}
                    onChange={e => setRedrawCoverPrompt(e.target.value)}
                    className="w-full p-3 bg-slate-900/60 border border-slate-700/60 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 font-mono leading-relaxed"
                  />
                </div>
              )}
            </div>

            {/** Footer Modal */}
            <div className="p-4 border-t border-fb-surface-hover/60 bg-slate-900/40 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRedrawTargetPages(null)}
                disabled={isSubmittingRedraw}
                className="px-4 py-2 bg-fb-surface-hover hover:bg-fb-surface-hover/80 text-fb-text font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmRedrawSubmit}
                disabled={isSubmittingRedraw || (!redrawAvatar && !redrawCover)}
                className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-50"
              >
                <span className={`material-symbols-outlined text-sm ${isSubmittingRedraw ? 'animate-spin' : ''}`}>
                  {isSubmittingRedraw ? 'sync' : 'autorenew'}
                </span>
                <span>
                  {isSubmittingRedraw
                    ? 'Đang đồng bộ tên & gửi hàng đợi...'
                    : `Đưa ${redrawTargetPages.length} Page Vào Hàng Đợi Vẽ Lại`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
