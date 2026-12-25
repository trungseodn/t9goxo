import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { ZTTeamFacebookService } from '../facebook/facebook.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as fs from 'fs';
import * as path from 'path';
import { ztteam_getReelsPath, ztteam_getImagesPath, ztteam_getStorageRoot } from '../common/ztteam_storage.util';
import { TelegramService, ztteam_extractErrorMessage } from '../telegram/telegram.service';

/**
 * ZTTeam: Kho Câu Hỏi Thảo Luận Tự Nhiên (Organic Discussion Starters)
 * Tuyệt đối tránh các từ khóa "Comment YES / NEXT / MORE" dễ bị thuật toán Meta phạt Engagement Bait.
 * Kích thích độc giả bày tỏ quan điểm thật để tăng thời gian tương tác và điểm đề xuất tự nhiên.
 */
export function ztteam_getRandomHookComment(seed?: string): string {
  const HOOK_TEMPLATES = [
    `What would you have done if you were in their shoes?`,
    `Do you think they handled this the right way, or went too far?`,
    `Would you have stayed quiet or spoken up right on the spot?`,
    `Honest question — how would you have reacted in that moment?`,
    `Sometimes the quietest people have the biggest turning points. What are your thoughts?`,
    `Was this reaction completely justified, or would you have handled it differently?`,
    `Have you ever seen something like this happen in real life?`,
    `If this happened to someone in your family, what advice would you give them?`,
    `At what point do you think enough is enough in a situation like this?`,
    `I'm curious where everyone stands on this one — who was really in the wrong here?`,
    `Would you have walked away, or stood your ground until the truth came out?`,
    `What part of this story surprised you the most?`
  ];

  if (seed) {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }
    const index = Math.abs(hash) % HOOK_TEMPLATES.length;
    return HOOK_TEMPLATES[index];
  }

  const randomIndex = Math.floor(Math.random() * HOOK_TEMPLATES.length);
  return HOOK_TEMPLATES[randomIndex];
}

/**
 * ZTTeam: Chuẩn hóa Caption ngắn gọn chuẩn Facebook Reels (1-2 câu hook + 3-4 hashtag xoay vòng)
 * - Loại bỏ các chuỗi Engagement Bait ("FULL STORY IN THE COMMENT 👇👇👇")
 * - Loại bỏ link ngoài (URL/UTM) ra khỏi caption Reels để tránh bị bóp phân phối
 * - Tránh tiêu đề VIẾT HOA TOÀN BỘ (ALL CAPS)
 */
export function ztteam_formatReelCaption(
  rawCaption?: string | null,
  fallbackTitle?: string | null,
  pageTags?: string[] | null,
  seed?: string
): string {
  const cleanText = (input: string) =>
    input
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/\.\.\.\s*FULL STORY IN THE COMMENT[^\n]*/gi, '')
      .replace(/FULL STORY IN THE COMMENT[^\n]*/gi, '')
      .replace(/(👉|🔥|📌|👇|🔗)\s*(Discover more|Read the full story|Check out the details|Full article link|Learn more|Read full story)[^\n]*/gi, '')
      .replace(/^PART\s+\d+(\s*\([^)]*\))?\s*[:\-–—]\s*/i, '')
      .replace(/\s*[-–—|]\s*VELNEXZ\b[^\n]*/gi, '')
      .replace(/\s+0\d{1,3}$/, '')
      .replace(/👇+/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const normalizeAllCaps = (text: string): string => {
    const letters = text.replace(/[^a-zA-Z]/g, '');
    if (letters.length > 12 && letters === letters.toUpperCase()) {
      const lower = text.toLowerCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    }
    return text;
  };

  let base = cleanText(rawCaption || '');
  const titleClean = normalizeAllCaps(cleanText(fallbackTitle || ''));

  if (!base) {
    base = titleClean || 'A story you will not forget.';
  } else {
    /** Lấy câu mở đầu ngắn gọn (tối đa ~210 ký tự) để tối ưu hiển thị Reels không bị cắt chữ */
    const lines = (rawCaption || '')
      .split(/\n+/)
      .map(l => cleanText(l))
      .filter(l => l.length > 0 && !/^#/.test(l) && !/^Read how the rest of the story/i.test(l));

    let chosen = '';
    if (lines.length >= 2 && lines[0].length < 130) {
      const firstLine = normalizeAllCaps(lines[0]);
      const secondSentence = (lines[1].match(/[^.!?]+[.!?]+/)?.[0] || lines[1]).trim();
      const needsPunct = !/[.!?…"”]$/.test(firstLine);
      chosen = `${firstLine}${needsPunct ? '.' : ''}\n${secondSentence}`.trim();
    } else if (lines.length > 0) {
      chosen = normalizeAllCaps(lines[0]);
    } else {
      chosen = normalizeAllCaps(base);
    }

    if (chosen.length > 175) {
      const cut = chosen.slice(0, 170);
      const lastBreak = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('!'), cut.lastIndexOf('?'), cut.lastIndexOf(' '));
      chosen = (lastBreak > 70 ? cut.slice(0, lastBreak) : cut).trim().replace(/[,;:\-]+$/, '') + '...';
    }
    base = chosen;
  }

  const topicText = `${fallbackTitle || ''} ${base}`;
  const isHistoryOrMilitary =
    /\b(war|ww2|wwii|world war|nazi|german|hitler|soviet|russian|army|soldier|admiral|carrier|cruiser|battleship|submarine|pilot|mustang|fighter|battle|tank|panzer|uss|hms|british|pearl harbor|chernobyl|vietnam|korea|bayonet|general|marines?|troops|allies|victorian|empire|raf|torpedo|division|19[0-9]{2}|18[0-9]{2})\b/i.test(
      topicText
    );

  let hash = 0;
  const s = seed || base;
  for (let i = 0; i < s.length; i++) {
    hash = (hash << 5) - hash + s.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);

  /** Giữ lại hashtag sẵn có nếu bài đã có (tối đa 4), hoặc sinh 3-4 hashtag khớp chủ đề xoay vòng */
  const existingTags = (rawCaption || '').match(/#[a-zA-Z0-9_]+/g) || [];
  let hashtags: string[] = [];

  if (existingTags.length >= 2) {
    hashtags = [...new Set(existingTags)].slice(0, 4);
  } else {
    const customPageTags = (pageTags || [])
      .map(t => '#' + String(t).replace(/[^a-zA-Z0-9]/g, '').toLowerCase())
      .filter(t => t.length > 2);

    const HASHTAG_POOLS = isHistoryOrMilitary
      ? [
          ['#history', '#militaryhistory', '#truestory', '#ww2'],
          ['#untoldhistory', '#historicalfacts', '#historylovers', '#reels'],
          ['#warhistory', '#realhistory', '#didyouknow', '#storytelling'],
          ['#historybuff', '#forgottenhistory', '#truestories', '#history'],
        ]
      : [
          ['#storytime', '#truestory', '#plottwist', '#reels'],
          ['#reallifestory', '#lifelessons', '#shortstory', '#storytelling'],
          ['#emotionalstory', '#unexpected', '#truestories', '#storyteller'],
          ['#familydrama', '#storytime', '#reallife', '#plottwist'],
        ];

    const pool = HASHTAG_POOLS[absHash % HASHTAG_POOLS.length];
    hashtags = [...new Set([...customPageTags.slice(0, 2), ...pool])].slice(0, 4);
  }

  /** ZTTeam: Câu hỏi thảo luận tự nhiên (tuyệt đối không engagement-bait) giúp kích thích 2-5 like/comment đầu tiên thoát vòng test 200-350 view */
  const DISCUSSION_QUESTIONS = isHistoryOrMilitary
    ? [
        'Did you know this story from history before today?',
        'Was that call pure brilliance or sheer luck?',
        'Why do you think this chapter of history is rarely talked about?',
        'How would you have handled that decision under pressure?',
        'Have you ever heard this untold story before?',
        'Which detail in this story surprised you the most?',
        'Would you have risked everything on that single move?',
        'Does this change how you look at that era?',
      ]
    : [
        'Would you have stayed quiet, or spoken up right on the spot?',
        'Do you think they handled this the right way, or went too far?',
        'What would you have done if you were in their shoes?',
        'Was this reaction justified, or would you have handled it differently?',
        'Would you have walked away, or stood your ground?',
        'Who do you think was really in the wrong here?',
        'At what point is enough truly enough in a situation like this?',
        'If this happened to someone in your family, what would you tell them?',
        'Honest take — would you have forgiven them after this?',
        'What part of this story caught you off guard the most?',
      ];
  const discussionQ = DISCUSSION_QUESTIONS[(absHash >> 3) % DISCUSSION_QUESTIONS.length];

  return `${base}\n\n${discussionQ}\n\n${hashtags.join(' ')}`.trim();
}

@Injectable()
export class ZTTeamPublisherCron {
  private readonly logger = new Logger(ZTTeamPublisherCron.name);
  private isPublishing = false;
  private isCheckingViews = false;
  private isCheckingComments = false;
  /** ZTTeam: Lưu vết thời điểm xuất bản gần nhất trên toàn hệ thống (mọi Page) để chống Burst API */
  private ztteam_lastGlobalPublishTimestamp = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly facebookService: ZTTeamFacebookService,
    private readonly eventEmitter: EventEmitter2,
    private readonly telegramService: TelegramService,
  ) { }

  @Cron(CronExpression.EVERY_MINUTE)
  async ztteam_handleCron() {
    if (process.env.ENABLE_AUTO_CRON === 'false') {
      return;
    }

    if (this.isPublishing) {
      this.logger.warn('Publisher cron is already running, skipping this tick');
      return;
    }
    this.isPublishing = true;

    try {

      /** 1. Tìm các Reel đã render xong đang chờ đăng (xếp theo thời gian tạo cũ nhất trước) */
      const pendingReels = await this.prisma.ztteam_reels.findMany({
        where: {
          status: 'COMPLETED',
          is_posted: false,
          source_type: { not: 'TIKTOK_CLONE' }
        },
        include: { page: { include: { fb_account: true } } },
        orderBy: { created_at: 'asc' },
      });

      /** 2. Tìm các Ảnh đã tạo xong đang chờ đăng (xếp theo thời gian tạo cũ nhất trước) */
      const pendingImages = await this.prisma.ztteam_images.findMany({
        where: {
          status: 'COMPLETED',
          is_posted: false,
        },
        include: { page: { include: { fb_account: true } } },
        orderBy: { created_at: 'asc' },
      });

      if (pendingReels.length === 0 && pendingImages.length === 0) {
        return;
      }

      /** 3. Tập hợp danh sách các Page có bài chờ đăng */
      const pagesMap = new Map<string, any>();
      for (const reel of pendingReels) {
        if (reel.page && !pagesMap.has(reel.page_id)) {
          pagesMap.set(reel.page_id, reel.page);
        }
      }
      for (const img of pendingImages) {
        if (img.page && img.page_id && !pagesMap.has(img.page_id)) {
          pagesMap.set(img.page_id, img.page);
        }
      }

      const now = new Date();
      const fbCooldowns = await this.ztteam_loadFbCooldowns();

      /** 4. Duyệt các Page để lọc ra danh sách bài viết ứng viên đủ điều kiện xuất bản */
      const eligibleCandidates: Array<{
        page: any;
        selectedItem: { type: 'reel_legacy' | 'image_reel' | 'image_only'; data: any };
        diffMinutesFromLastPost: number;
        itemCreatedAt: number;
        slotLatenessMinutes: number;
      }> = [];

      for (const [pageId, page] of pagesMap.entries()) {
        const { auto_publish_enabled, schedule_mode, schedule_fixed_times, schedule_immediate_gap_minutes, post_format } = page;

        /** Nếu Page đang tắt tự động đăng bài hoặc bị vô hiệu hóa thì bỏ qua */
        if (auto_publish_enabled === false || page.is_active === false) {
          continue;
        }

        /** ZTTeam: Facebook đang chặn (Code 368) tài khoản/Page này -> nghỉ hẳn, không gọi API để block không bị kéo dài */
        const cooldownUntil = this.ztteam_getActiveCooldown(fbCooldowns, page, now);
        if (cooldownUntil) {
          continue;
        }

        /** 1. Lấy bài đăng THÀNH CÔNG gần nhất (is_posted = true) của Page này để tính khoảng cách thời gian theo posted_at thực tế */
        const lastPostedReel = await this.prisma.ztteam_reels.findFirst({
          where: {
            page_id: pageId,
            is_posted: true,
          },
          orderBy: { posted_at: 'desc' },
        });
        const lastPostedImage = await this.prisma.ztteam_images.findFirst({
          where: {
            page_id: pageId,
            is_posted: true,
          },
          orderBy: { posted_at: 'desc' },
        });

        let lastPostTime: Date | null = null;
        let lastPostType: 'reel' | 'image' | null = null;

        if (lastPostedReel && (lastPostedReel.posted_at || lastPostedReel.created_at)) {
          lastPostTime = new Date(lastPostedReel.posted_at || lastPostedReel.created_at);
          lastPostType = 'reel';
        }
        if (lastPostedImage && (lastPostedImage.posted_at || lastPostedImage.created_at)) {
          const imageTime = new Date(lastPostedImage.posted_at || lastPostedImage.created_at);
          if (!lastPostTime || imageTime > lastPostTime) {
            lastPostTime = imageTime;
            lastPostType = 'image';
          }
        }

        /** 2. Kiểm tra nếu Page có bài thất bại (FAILED) trong 10 phút qua -> Giãn cách an toàn để tránh spam Facebook */
        const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
        const recentFailed = await this.prisma.ztteam_images.findFirst({
          where: {
            page_id: pageId,
            status: 'FAILED',
            updated_at: { gte: tenMinutesAgo },
          },
        }) || await this.prisma.ztteam_reels.findFirst({
          where: {
            page_id: pageId,
            status: 'FAILED',
            updated_at: { gte: tenMinutesAgo },
          },
        });

        if (recentFailed) {
          this.logger.log(`Page ${page.name}: Có bài vừa thất bại trong 10 phút qua -> Tạm hoãn 10 phút để bảo vệ tài khoản.`);
          continue;
        }

        const diffMinutesFromLastPost = lastPostTime ? Math.floor((now.getTime() - lastPostTime.getTime()) / 60000) : Infinity;

        let shouldPublish = false;
        let slotLatenessMinutes = 0;

        if (schedule_mode === 'fixed') {
          if (schedule_fixed_times && Array.isArray(schedule_fixed_times) && schedule_fixed_times.length > 0) {
            /**
             * ZTTeam: Thuật toán xác định Slot xuất bản chuẩn xác tuyệt đối (Bulletproof Absolute Slot Resolution)
             * Giải quyết triệt để 2 lỗi nghiêm trọng:
             * 1. Lỗi lặp nửa đêm: Các slot sau 23:00 không còn bị tính nhầm sang 23:00 hôm sau, chống đăng lặp 4-6 lần.
             * 2. Lỗi bỏ lỡ: Cửa sổ dung sai mở rộng lên 120 phút (thay vì 60 phút) kèm cơ chế bắt kịp (Catch-up) tự động.
             */
            const nowMs = now.getTime();

            /** Luôn tính giờ và phút theo múi giờ chuẩn Việt Nam (Asia/Ho_Chi_Minh - UTC+7) */
            const vnFormatter = new Intl.DateTimeFormat('en-US', {
              timeZone: 'Asia/Ho_Chi_Minh',
              year: 'numeric',
              month: 'numeric',
              day: 'numeric',
              hour: 'numeric',
              minute: 'numeric',
              hour12: false,
            });
            const parts = vnFormatter.formatToParts(now);
            const vnYear = parseInt(parts.find(p => p.type === 'year')?.value || '1970', 10);
            const vnMonth = parseInt(parts.find(p => p.type === 'month')?.value || '1', 10) - 1;
            const vnDay = parseInt(parts.find(p => p.type === 'day')?.value || '1', 10);

            /**
             * Tạo danh sách các slot trong 2 ngày (hôm qua và hôm nay theo giờ VN)
             * Đảm bảo bao quát trọn vẹn các khung giờ vắt qua nửa đêm (23:xx -> 01:xx)
             */
            const candidateSlots: Array<{ slotTime: Date; timeStr: string }> = [];

            for (const offsetDay of [-1, 0]) {
              for (const timeStr of schedule_fixed_times as string[]) {
                const [h, m] = timeStr.split(':').map(Number);
                // Giờ VN (UTC+7) -> Trừ 7 giờ để ra UTC chính xác
                const slotUtc = new Date(Date.UTC(vnYear, vnMonth, vnDay + offsetDay, h - 7, m, 0, 0));
                candidateSlots.push({ slotTime: slotUtc, timeStr });
              }
            }

            // Sắp xếp các slot theo trình tự thời gian tăng dần
            candidateSlots.sort((a, b) => a.slotTime.getTime() - b.slotTime.getTime());

            // Dung sai cửa sổ xuất bản: 120 phút (2 tiếng)
            const TOLERANCE_WINDOW_MS = 120 * 60 * 1000;

            for (const candidate of candidateSlots) {
              const slotMs = candidate.slotTime.getTime();
              const diffFromSlotMs = nowMs - slotMs;

              // Slot này chưa tới giờ đăng (vẫn còn trong tương lai) -> bỏ qua
              if (diffFromSlotMs < 0) {
                continue;
              }

              // Slot này đã quá hạn hơn 120 phút -> đã quá hạn, không bù nữa
              if (diffFromSlotMs > TOLERANCE_WINDOW_MS) {
                continue;
              }

              /**
               * Kiểm tra xem slot này ĐÃ CÓ BÀI ĐĂNG THÀNH CÔNG NÀO CHƯA
               * Một bài đăng được tính cho slot này nếu posted_at nằm từ (slotMs - 15 phút) trở đi
               */
              const isAlreadyPublished = lastPostTime && (lastPostTime.getTime() >= slotMs - 15 * 60 * 1000);

              if (isAlreadyPublished) {
                // Slot này đã xuất bản thành công -> tiếp tục kiểm tra các slot khác
                continue;
              }

              /** Nếu Page vừa đăng bài gần nhất cách đây dưới 15 phút -> Chờ thêm để đảm bảo giãn cách an toàn */
              if (diffMinutesFromLastPost < 15) {
                this.logger.log(`Page ${page.name}: Slot ${candidate.timeStr} chưa đăng nhưng bài trước vừa đăng cách đây ${diffMinutesFromLastPost}m (< 15m). Chờ thêm.`);
                break;
              }

              // Slot này đủ điều kiện xuất bản ngay!
              shouldPublish = true;
              slotLatenessMinutes = Math.floor(diffFromSlotMs / 60000);
              this.logger.log(`Page ${page.name}: Slot ${candidate.timeStr} đủ điều kiện xuất bản (Đã qua giờ hẹn: ${slotLatenessMinutes} phút).`);
              break;
            }
          }
        } else {
          /** immediate / gap mode */
          const gapMinutes = schedule_immediate_gap_minutes || 60;
          if (!lastPostTime || diffMinutesFromLastPost >= gapMinutes) {
            shouldPublish = true;
            slotLatenessMinutes = lastPostTime ? diffMinutesFromLastPost - gapMinutes : 999;
          } else {
            this.logger.log(`Page ${page.name}: Waiting for gap (${diffMinutesFromLastPost}/${gapMinutes}m).`);
          }
        }

        if (!shouldPublish) {
          continue;
        }

        /** 5. Phân loại bài đăng Video Reel và Ảnh cho Page này */
        const pageReelsOld = pendingReels.filter(r => r.page_id === pageId);
        const pageImagesWithVideo = pendingImages.filter(i => i.page_id === pageId && i.video_url);
        /**
         * ZTTeam: Bài đang chờ render video (video_status = PENDING) KHÔNG được coi là "ảnh sẵn sàng".
         * Trước đây crawler tạo bài với status COMPLETED + video_status PENDING, publisher lấy ngay làm ảnh
         * trước khi video kịp render -> Page cấu hình reel/mixed bị đăng ảnh hàng loạt.
         * Chỉ fallback sang ảnh khi video chờ quá VIDEO_RENDER_WAIT_MINUTES (tránh kẹt bài nếu render lỗi/treo).
         */
        const VIDEO_RENDER_WAIT_MINUTES = 180;
        const pageImagesOnly = pendingImages.filter(i => {
          if (i.page_id !== pageId || i.video_url) return false;
          if (i.video_status !== 'PENDING') return true;
          const ageMinutes = (now.getTime() - new Date(i.created_at).getTime()) / 60000;
          return ageMinutes >= VIDEO_RENDER_WAIT_MINUTES;
        });

        /** Tập hợp tất cả các ứng viên Reel */
        const allAvailableReels = [
          ...pageReelsOld.map(r => ({ type: 'reel_legacy' as const, data: r })),
          ...pageImagesWithVideo.map(i => ({ type: 'image_reel' as const, data: i })),
        ];

        /** Tập hợp tất cả các ứng viên Ảnh */
        const allAvailableImages = pageImagesOnly.map(i => ({ type: 'image_only' as const, data: i }));

        let selectedItem: { type: 'reel_legacy' | 'image_reel' | 'image_only'; data: any } | null = null;

        if (post_format === 'reel') {
          /** Cấu hình: Nếu chọn reel thì đăng reel, nếu bài chuẩn bị đăng ko có reel thì đăng ảnh (đảm bảo phải có bài để đăng) */
          if (allAvailableReels.length > 0) {
            selectedItem = allAvailableReels[0];
          } else if (allAvailableImages.length > 0) {
            selectedItem = allAvailableImages[0];
          } else if (pageImagesWithVideo.length > 0) {
            selectedItem = { type: 'image_only', data: pageImagesWithVideo[0] };
          }
        } else if (post_format === 'image') {
          /** Cấu hình: Nếu chọn ảnh thì chắc chắn phải đăng ảnh */
          if (allAvailableImages.length > 0) {
            selectedItem = allAvailableImages[0];
          } else if (pageImagesWithVideo.length > 0) {
            selectedItem = { type: 'image_only', data: pageImagesWithVideo[0] };
          }
        } else {
          /** Cấu hình: Nếu chọn ảnh và reel xen kẽ thì đăng đúng chuẩn, trường hợp reel ko có vẫn đăng ảnh */
          if (lastPostType === 'reel') {
            /** Lượt trước đăng Reel -> Lượt này đăng Ảnh */
            if (allAvailableImages.length > 0) {
              selectedItem = allAvailableImages[0];
            } else if (pageImagesWithVideo.length > 0) {
              selectedItem = { type: 'image_only', data: pageImagesWithVideo[0] };
            }
          } else {
            /** Lượt trước đăng Ảnh -> Lượt này đăng Reel. Trường hợp reel ko có vẫn đăng ảnh */
            if (allAvailableReels.length > 0) {
              selectedItem = allAvailableReels[0];
            } else if (allAvailableImages.length > 0) {
              selectedItem = allAvailableImages[0];
            } else if (pageImagesWithVideo.length > 0) {
              selectedItem = { type: 'image_only', data: pageImagesWithVideo[0] };
            }
          }
        }

        if (selectedItem) {
          const itemDate = selectedItem.data.created_at || selectedItem.data.updated_at || now;
          eligibleCandidates.push({
            page,
            selectedItem,
            diffMinutesFromLastPost,
            itemCreatedAt: new Date(itemDate).getTime(),
            slotLatenessMinutes,
          });
        } else {
          this.logger.log(`Page ${page.name}: Không có bài viết đáp ứng điều kiện theo cấu hình "${post_format}" -> Bỏ qua, không gọi API đăng Facebook.`);
        }
      }

      if (eligibleCandidates.length === 0) {
        return;
      }

      /**
       * ZTTeam: Thuật toán điều phối hàng đợi thông minh (Smart Priority Dispatcher):
       * 1. Ưu tiên hàng đầu cho Page có slot bị trễ nhiều nhất (slotLatenessMinutes giảm dần) để bắt kịp slot đã lỡ
       * 2. Nếu bằng nhau, ưu tiên Page lâu nhất chưa có bài đăng (diffMinutesFromLastPost giảm dần)
       * 3. Cuối cùng ưu tiên bài viết được tạo sớm nhất (itemCreatedAt tăng dần)
       */
      eligibleCandidates.sort((a, b) => {
        if (b.slotLatenessMinutes !== a.slotLatenessMinutes) {
          return b.slotLatenessMinutes - a.slotLatenessMinutes;
        }
        if (b.diffMinutesFromLastPost !== a.diffMinutesFromLastPost) {
          return b.diffMinutesFromLastPost - a.diffMinutesFromLastPost;
        }
        return a.itemCreatedAt - b.itemCreatedAt;
      });

      this.logger.log(`[ZTTeam Global Dispatcher] Có ${eligibleCandidates.length} bài sẵn sàng xuất bản. Đang điều phối hàng đợi...`);

      /**
       * ZTTeam Multi-Page Dispatcher:
       * Điều phối tối đa 6 Page khác nhau trong mỗi phút để giải tỏa hàng đợi nhanh chóng
       * Giãn cách an toàn 2.5 giây giữa các Page khác nhau (Meta Rate Limit áp dụng theo từng Page độc lập)
       */
      const MAX_POSTS_PER_MINUTE_BATCH = 6;
      const dispatchedPageIds = new Set<string>();

      for (const candidate of eligibleCandidates) {
        if (dispatchedPageIds.size >= MAX_POSTS_PER_MINUTE_BATCH) {
          break;
        }

        const { selectedItem, page } = candidate;
        if (dispatchedPageIds.has(page.id)) {
          continue;
        }

        if (dispatchedPageIds.size > 0) {
          this.logger.log(`[ZTTeam Global Dispatcher] Giãn cách an toàn: Chờ 2.5s trước khi xuất bản Page tiếp theo...`);
          await new Promise(resolve => setTimeout(resolve, 2500));
        }

        dispatchedPageIds.add(page.id);
        this.logger.log(`[ZTTeam Global Dispatcher] Đang xuất bản (${dispatchedPageIds.size}/${MAX_POSTS_PER_MINUTE_BATCH}) cho Page: ${page.name} (Đã chờ: ${candidate.diffMinutesFromLastPost === Infinity ? 'Mới/Vô cực' : candidate.diffMinutesFromLastPost + 'm'} | Độ trễ slot: ${candidate.slotLatenessMinutes}m)`);

        try {
          if (selectedItem.type === 'reel_legacy') {
            await this.ztteam_publishReel(selectedItem.data, page);
          } else if (selectedItem.type === 'image_only') {
            await this.ztteam_publishImage(selectedItem.data, page, true);
          } else {
            await this.ztteam_publishImage(selectedItem.data, page, false);
          }
        } catch (publishErr: any) {
          this.logger.error(`[ZTTeam Global Dispatcher] Lỗi xuất bản cho Page ${page.name}: ${publishErr.message}`);
        }
      }

      this.ztteam_lastGlobalPublishTimestamp = Date.now();
    } catch (error: any) {
      this.logger.error(`Unified publisher cron error: ${error.message}`);
    } finally {
      this.isPublishing = false;
    }
  }

  /**
   * Đăng video Reel lên Facebook Page
   */
  private async ztteam_publishReel(reel: any, page: any) {
    this.logger.log(`Auto-publishing reel ${reel.id} to page ${page.name}...`);

    try {
      const videoPath = ztteam_getReelsPath(reel.id, 'output.mp4');

      if (!fs.existsSync(videoPath)) {
        throw new Error('File video không tồn tại trên server');
      }

      let description = ztteam_formatReelCaption(
        reel.ai_caption,
        reel.wp_post_title,
        page?.tags,
        reel.id
      );

      const slugify = (text: string) => {
        if (!text) return '';
        return text.toString().toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, '-').replace(/[^\w\-]+/g, '').replace(/\-\-+/g, '-').trim();
      };

      const utmMedium = slugify(page?.fb_account?.name || 'account');
      const utmCampaign = slugify(page?.name || 'page');
      const trackingLink = reel.wp_post_url ? `${reel.wp_post_url}${reel.wp_post_url.includes('?') ? '&' : '?'}utm_source=reel&utm_medium=${utmMedium}&utm_campaign=${utmCampaign}` : '';

      const isViewThreshold = page.link_mode === 'view_threshold';
      const isNone = page.link_mode === 'none';
      const isImmediate = page.link_mode === 'immediate';

      /** ZTTeam: Tuyệt đối giữ sạch Caption Reels (không gắn URL ngoài vào caption để không bị Facebook bóp reach) */
      const response = await this.facebookService.ztteam_publishReel(
        page.fb_page_id,
        videoPath,
        description
      );

      if (isImmediate && (page.add_link_to_comment || page.add_link_to_caption) && reel.wp_post_url && response.id) {
        try {
          const commentPrefixes = [
            'Read the full story here:',
            'Full article:',
            'Continue reading here:',
            'Full details:',
            'More from this story:'
          ];
          const commentPrefix = commentPrefixes[Math.floor(Math.random() * commentPrefixes.length)];
          await this.facebookService.ztteam_publishComment(
            page.fb_page_id,
            response.id,
            `${commentPrefix} ${trackingLink}`
          );
        } catch (e: any) {
          this.logger.error(`Failed to post comment for reel ${reel.id}: ${e.message}`);
        }
      }

      await this.prisma.ztteam_reels.update({
        where: { id: reel.id },
        data: {
          status: 'POSTED',
          is_posted: true,
          posted_at: new Date(),
          fb_post_id: response.id,
          post_retry_count: 0,
          link_injected: isViewThreshold ? false : true,
          link_injected_at: (isImmediate && (page.add_link_to_caption || page.add_link_to_comment)) ? new Date() : null,
        }
      });

      if (page.token_status === 'checkpoint_required') {
        await this.prisma.ztteam_pages.update({
          where: { id: page.id },
          data: { token_status: 'active' }
        }).catch(() => {});
        this.logger.log(`[CIRCUIT BREAKER] Page ${page.name} posted reel successfully -> cleared checkpoint_required to active`);
      }

      this.eventEmitter.emit('reel.updated', { id: reel.id, status: 'POSTED', fb_post_id: response.id });
      this.logger.log(`Reel ${reel.id} successfully auto-published to page ${page.name}`);
    } catch (error: any) {
      const extractedError = ztteam_extractErrorMessage(error);
      const isIdentityCheckpoint =
        extractedError.includes('4854002') ||
        extractedError.includes('xác nhận danh tính') ||
        extractedError.includes('confirm your identity');

      /**
       * ZTTeam: Facebook chặn tạm thời (Code 368 rate limit / security limit) -> KHÔNG tính là lần thử, KHÔNG đánh FAILED.
       * Đặt cooldown cho tài khoản/Page và giữ bài lại để đăng sau khi hết chặn.
       * Trước đây hệ thống thử lại liên tục -> đốt hàng trăm bài thành FAILED và kéo dài thời gian bị chặn.
       */
      const fbBlockKind = isIdentityCheckpoint ? null : this.ztteam_classifyFbBlock(extractedError);
      if (fbBlockKind) {
        await this.ztteam_applyFbCooldown(page, fbBlockKind, extractedError);
        await this.prisma.ztteam_reels.update({
          where: { id: reel.id },
          data: { error_log: `[FB COOLDOWN ${fbBlockKind}] Facebook tạm chặn, bài được giữ lại để đăng sau: ${extractedError}` },
        }).catch(() => {});
        return;
      }

      let currentRetries = (reel.post_retry_count || 0) + 1;
      this.logger.error(`Failed to auto-publish reel ${reel.id} (Attempt ${currentRetries}/3): ${extractedError}`);

      if (isIdentityCheckpoint) {
        /**
         * ZTTeam: Kích hoạt Circuit Breaker ngay lập tức!
         * Meta yêu cầu xác nhận danh tính trên điện thoại.
         * Dừng thử lại ngay (set 3) và tạm dừng auto_publish trên Page để bảo vệ BM và các Page khác.
         */
        currentRetries = 3;
        await this.prisma.ztteam_pages.update({
          where: { id: page.id },
          data: {
            auto_publish_enabled: false,
            token_status: 'checkpoint_required'
          }
        }).catch(() => {});
        this.logger.warn(`[CIRCUIT BREAKER] Page ${page.name} kích hoạt bảo vệ do Facebook yêu cầu xác nhận danh tính. Tạm ngưng auto-publish.`);
      }

      if (currentRetries < 3) {
        await this.prisma.ztteam_reels.update({
          where: { id: reel.id },
          data: {
            post_retry_count: currentRetries,
            error_log: `Lần thử ${currentRetries}/3 thất bại: ${extractedError}`,
          }
        });
        this.logger.log(`Reel ${reel.id} kept in COMPLETED status for next time slot retry (Attempt ${currentRetries}/3)`);
      } else {
        await this.prisma.ztteam_reels.update({
          where: { id: reel.id },
          data: {
            status: 'FAILED',
            post_retry_count: currentRetries,
            error_log: isIdentityCheckpoint
              ? `[CIRCUIT BREAKER] Facebook yêu cầu Quản trị viên mở điện thoại xác minh danh tính (Subcode 4854002): ${extractedError}`
              : `Lỗi đăng bài sau 3 lần thử: ${extractedError}`,
          }
        });

        let ownerEmail = 'N/A';
        if (page?.fb_account?.owner_user_id) {
          const u = await this.prisma.ztteam_users.findUnique({ where: { id: page.fb_account.owner_user_id }, select: { email: true } });
          if (u) ownerEmail = u.email;
        }

        const alertMsg = this.telegramService.ztteam_formatAlert({
          systemName: isIdentityCheckpoint ? 'Xác Minh Danh Tính Fanpage' : 'Xuất Bản Fanpage (Đăng Video Reel)',
          fanpageName: page.name || 'Không rõ',
          postTitle: reel.wp_post_title || 'Video Reel',
          step: 'Đăng tải video Reel lên Facebook qua Graph API',
          rawError: extractedError,
          nextAction: isIdentityCheckpoint
            ? 'Hệ thống đã tự động tạm ngắt xuất bản trên Page này để bảo vệ BM. Vui lòng mở ứng dụng Facebook trên điện thoại -> Chuyển sang Page -> Đăng thử 1 bài viết để xác nhận danh tính, sau đó bật lại tự động đăng trên web.'
            : 'Đã thử lại 3 lần thất bại. Vui lòng kiểm tra lại token Fanpage hoặc quyền đăng bài.',
          memberEmail: ownerEmail,
        });
        this.telegramService.ztteam_sendMessage(alertMsg).catch(() => {});
      }
    }
  }

  /**
   * Đăng bài ảnh lên Facebook Page
   */
  private async ztteam_publishImage(image: any, page: any, forceImageOnly = false) {
    this.logger.log(`Auto-publishing image ${image.id} to page ${page.name} (forceImageOnly: ${forceImageOnly})...`);

    try {
      let absoluteImagePath = ztteam_getImagesPath(image.id, 'output.png');

      /** Fallback to image.image_url if output.png is not in standard dir */
      if (!fs.existsSync(absoluteImagePath) && image.image_url) {
        let fallback: string;
        if (image.image_url.startsWith('/storage') || image.image_url.startsWith('storage')) {
          fallback = path.join(ztteam_getStorageRoot(), image.image_url.replace(/^\/?storage[/\\]?/, ''));
        } else if (fs.existsSync(image.image_url)) {
          fallback = image.image_url;
        } else {
          fallback = path.join(ztteam_getStorageRoot(), image.image_url.replace(/^[/\\]+/, ''));
        }
        if (fs.existsSync(fallback)) {
          absoluteImagePath = fallback;
        }
      }

      if (!fs.existsSync(absoluteImagePath)) {
        this.logger.warn(`File ảnh không tồn tại trên server: ${absoluteImagePath}`);
        await this.prisma.ztteam_images.update({
          where: { id: image.id },
          data: {
            status: 'FAILED',
            error_log: 'File ảnh không tồn tại trên máy chủ (được tạo từ môi trường khác hoặc đã bị xóa)',
          }
        });
        return;
      }

      let caption = image.ai_caption || image.wp_post_title || '';

      const slugify = (text: string) => {
        if (!text) return '';
        return text.toString().toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, '-').replace(/[^\w\-]+/g, '').replace(/\-\-+/g, '-').trim();
      };

      let absoluteVideoPath = '';
      if (image.video_url && !forceImageOnly) {
        if (image.video_url.startsWith('/storage/')) {
          absoluteVideoPath = path.join(ztteam_getStorageRoot(), image.video_url.replace(/^\/storage\//, ''));
        } else {
          absoluteVideoPath = path.join(ztteam_getStorageRoot(), image.video_url.replace(/^[/\\]+/, ''));
        }
      }
      const willPublishAsReel = Boolean(absoluteVideoPath && fs.existsSync(absoluteVideoPath));

      const utmSource = willPublishAsReel ? 'reel' : 'image';
      const utmMedium = slugify(page?.fb_account?.name || 'account');
      const utmCampaign = slugify(page?.name || 'page');
      const trackingLink = image.wp_post_url ? `${image.wp_post_url}${image.wp_post_url.includes('?') ? '&' : '?'}utm_source=${utmSource}&utm_medium=${utmMedium}&utm_campaign=${utmCampaign}` : '';

      const isViewThreshold = page.link_mode === 'view_threshold';
      const isNone = page.link_mode === 'none';
      const isImmediate = page.link_mode === 'immediate';

      if (willPublishAsReel) {
        /** ZTTeam: Reels dùng caption ngắn gọn + 3-4 hashtag chuẩn Reels, tuyệt đối không nhét link ngoài vào caption */
        caption = ztteam_formatReelCaption(image.ai_caption, image.wp_post_title, page?.tags, image.id);
      } else if (isImmediate && page.add_link_to_caption && image.wp_post_url) {
        const prefixes = [
          'Read the full story here:',
          'Full article:',
          'Continue reading here:',
          'Full details:',
          'More from this story:'
        ];
        const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        caption = `${caption}\n\n${prefix} ${trackingLink}`;
      }

      let fbPostId: string;
      /** ZTTeam: Nếu bài viết đã tạo Video Reel và không bắt buộc chỉ đăng ảnh, ưu tiên xuất bản Reel lên Facebook */
      if (willPublishAsReel) {
        const response = await this.facebookService.ztteam_publishReel(
          page.fb_page_id,
          absoluteVideoPath,
          caption
        );
        fbPostId = response.id;
      } else {
        fbPostId = await this.facebookService.ztteam_publishPhoto(
          page.fb_page_id,
          absoluteImagePath,
          caption
        );
      }

      const shouldPostImmediateComment =
        isImmediate &&
        image.wp_post_url &&
        fbPostId &&
        (page.add_link_to_comment || (willPublishAsReel && page.add_link_to_caption));

      if (shouldPostImmediateComment) {
        try {
          const commentPrefixes = [
            'Read the full story here:',
            'Full article:',
            'Continue reading here:',
            'Full details:',
            'More from this story:'
          ];
          const commentPrefix = commentPrefixes[Math.floor(Math.random() * commentPrefixes.length)];
          await this.facebookService.ztteam_publishComment(
            page.fb_page_id,
            fbPostId,
            `${commentPrefix} ${trackingLink}`
          );
        } catch (e: any) {
          this.logger.error(`Failed to post immediate comment for image ${image.id}: ${e.message}`);
        }
      }

      await this.prisma.ztteam_images.update({
        where: { id: image.id },
        data: {
          is_posted: true,
          posted_at: new Date(),
          fb_post_id: fbPostId,
          status: 'POSTED',
          comment_step: page.link_mode === 'delayed_2step' ? 0 : 99,
          link_injected: isViewThreshold ? false : true,
          link_injected_at: (isImmediate && (page.add_link_to_caption || page.add_link_to_comment)) ? new Date() : null,
          post_retry_count: 0,
        }
      });

      if (page.token_status === 'checkpoint_required') {
        await this.prisma.ztteam_pages.update({
          where: { id: page.id },
          data: { token_status: 'active' }
        }).catch(() => {});
        this.logger.log(`[CIRCUIT BREAKER] Page ${page.name} posted image successfully -> cleared checkpoint_required to active`);
      }

      this.logger.log(`Successfully published image ${image.id} to page ${page.name}, Post ID: ${fbPostId} (Comment Step 0 scheduled)`);
      this.eventEmitter.emit('image.posted', { imageId: image.id, pageId: page.id });
    } catch (error: any) {
      const extractedError = ztteam_extractErrorMessage(error);
      const isIdentityCheckpoint =
        extractedError.includes('4854002') ||
        extractedError.includes('xác nhận danh tính') ||
        extractedError.includes('confirm your identity');

      /**
       * ZTTeam: Facebook chặn tạm thời (Code 368 rate limit / security limit) -> KHÔNG tính là lần thử, KHÔNG đánh FAILED.
       * Đặt cooldown cho tài khoản/Page và giữ bài lại để đăng sau khi hết chặn.
       * Trước đây hệ thống thử lại liên tục -> đốt hàng trăm bài thành FAILED và kéo dài thời gian bị chặn.
       */
      const fbBlockKind = isIdentityCheckpoint ? null : this.ztteam_classifyFbBlock(extractedError);
      if (fbBlockKind) {
        await this.ztteam_applyFbCooldown(page, fbBlockKind, extractedError);
        await this.prisma.ztteam_images.update({
          where: { id: image.id },
          data: { error_log: `[FB COOLDOWN ${fbBlockKind}] Facebook tạm chặn, bài được giữ lại để đăng sau: ${extractedError}` },
        }).catch(() => {});
        return;
      }

      let currentRetries = (image.post_retry_count || 0) + 1;
      this.logger.error(`Failed to auto-publish image ${image.id} (Attempt ${currentRetries}/3): ${extractedError}`);

      if (isIdentityCheckpoint) {
        /**
         * ZTTeam: Kích hoạt Circuit Breaker ngay lập tức!
         * Meta yêu cầu xác nhận danh tính trên điện thoại.
         * Dừng thử lại ngay (set 3) và tạm dừng auto_publish trên Page để bảo vệ BM và các Page khác.
         */
        currentRetries = 3;
        await this.prisma.ztteam_pages.update({
          where: { id: page.id },
          data: {
            auto_publish_enabled: false,
            token_status: 'checkpoint_required'
          }
        }).catch(() => {});
        this.logger.warn(`[CIRCUIT BREAKER] Page ${page.name} kích hoạt bảo vệ do Facebook yêu cầu xác nhận danh tính. Tạm ngưng auto-publish.`);
      }

      if (currentRetries < 3) {
        await this.prisma.ztteam_images.update({
          where: { id: image.id },
          data: {
            post_retry_count: currentRetries,
            error_log: `Lần thử ${currentRetries}/3 thất bại: ${extractedError}`
          }
        });
        this.logger.log(`Image ${image.id} kept in COMPLETED status for next time slot retry (Attempt ${currentRetries}/3)`);
      } else {
        await this.prisma.ztteam_images.update({
          where: { id: image.id },
          data: {
            status: 'FAILED',
            post_retry_count: currentRetries,
            error_log: isIdentityCheckpoint
              ? `[CIRCUIT BREAKER] Facebook yêu cầu Quản trị viên mở điện thoại xác minh danh tính (Subcode 4854002): ${extractedError}`
              : `Lỗi đăng ảnh sau 3 lần thử: ${extractedError}`
          }
        });

        let ownerEmail = 'N/A';
        if (page?.fb_account?.owner_user_id) {
          const u = await this.prisma.ztteam_users.findUnique({ where: { id: page.fb_account.owner_user_id }, select: { email: true } });
          if (u) ownerEmail = u.email;
        }

        const alertMsg = this.telegramService.ztteam_formatAlert({
          systemName: isIdentityCheckpoint ? 'Xác Minh Danh Tính Fanpage' : 'Xuất Bản Fanpage (Đăng Ảnh 2K)',
          fanpageName: page.name || 'Không rõ',
          postTitle: image.wp_post_title || 'Bài viết ảnh',
          step: 'Đăng tải ảnh 2K và nội dung Caption lên Fanpage Facebook',
          rawError: extractedError,
          nextAction: isIdentityCheckpoint
            ? 'Hệ thống đã tự động tạm ngắt xuất bản trên Page này để bảo vệ BM. Vui lòng mở ứng dụng Facebook trên điện thoại -> Chuyển sang Page -> Đăng thử 1 bài viết để xác nhận danh tính, sau đó bật lại tự động đăng trên web.'
            : 'Đã thử lại 3 lần thất bại. Vui lòng kiểm tra lại token Fanpage hoặc kết nối mạng.',
          memberEmail: ownerEmail,
        });
        this.telegramService.ztteam_sendMessage(alertMsg).catch(() => {});
      }
    }
  }

  /**
   * ZTTeam FB Cooldown: lưu trong ztteam_settings (key fb_cooldown_acc_<accountId> / fb_cooldown_page_<pageId>, value ISO date)
   * - rate_limit (368/1390008 "We limit how often you can post"): chặn theo tài khoản FB -> nghỉ cả tài khoản 6 giờ
   * - security_limited (368/1404112 "limited access to the site for a few days"): nghỉ riêng Page đó 48 giờ
   */
  private static readonly FB_COOLDOWN_PREFIX = 'fb_cooldown_';
  private static readonly FB_COOLDOWN_HOURS = { rate_limit: 6, security_limited: 48 } as const;

  private async ztteam_loadFbCooldowns(): Promise<Map<string, Date>> {
    const map = new Map<string, Date>();
    try {
      const rows = await this.prisma.ztteam_settings.findMany({
        where: { key: { startsWith: ZTTeamPublisherCron.FB_COOLDOWN_PREFIX } },
      });
      for (const r of rows) {
        const until = new Date(r.value);
        if (!isNaN(until.getTime())) map.set(r.key, until);
      }
    } catch (e: any) {
      this.logger.error(`[FB Cooldown] Không đọc được cooldown: ${e.message}`);
    }
    return map;
  }

  private ztteam_getActiveCooldown(cooldowns: Map<string, Date>, page: any, now: Date): Date | null {
    const keys = [`${ZTTeamPublisherCron.FB_COOLDOWN_PREFIX}page_${page.id}`];
    if (page.fb_account_id) keys.push(`${ZTTeamPublisherCron.FB_COOLDOWN_PREFIX}acc_${page.fb_account_id}`);
    let latest: Date | null = null;
    for (const k of keys) {
      const until = cooldowns.get(k);
      if (until && until > now && (!latest || until > latest)) latest = until;
    }
    return latest;
  }

  private ztteam_classifyFbBlock(err: string): 'rate_limit' | 'security_limited' | null {
    if (err.includes('1404112') || err.includes('limited access to the site')) return 'security_limited';
    if (err.includes('1390008') || err.includes('We limit how often you can post')) return 'rate_limit';
    return null;
  }

  private async ztteam_applyFbCooldown(page: any, kind: 'rate_limit' | 'security_limited', err: string): Promise<void> {
    const byAccount = kind === 'rate_limit' && !!page.fb_account_id;
    const key = `${ZTTeamPublisherCron.FB_COOLDOWN_PREFIX}${byAccount ? `acc_${page.fb_account_id}` : `page_${page.id}`}`;
    const hours = ZTTeamPublisherCron.FB_COOLDOWN_HOURS[kind];
    const until = new Date(Date.now() + hours * 60 * 60 * 1000);
    try {
      const existing = await this.prisma.ztteam_settings.findUnique({ where: { key } });
      const wasActive = existing && new Date(existing.value) > new Date();
      await this.prisma.ztteam_settings.upsert({
        where: { key },
        create: { key, value: until.toISOString() },
        update: { value: until.toISOString() },
      });
      const scope = byAccount ? `tài khoản FB "${page.fb_account?.name || page.fb_account_id}" (mọi Page)` : `Page "${page.name}"`;
      this.logger.warn(`[FB Cooldown] ${kind}: tạm dừng ${scope} ${hours} giờ tới ${until.toISOString()}`);
      if (!wasActive) {
        this.telegramService.ztteam_sendMessage(
          `⛔ *[FACEBOOK TẠM CHẶN - TỰ ĐỘNG NGHỈ]*\n\n` +
          `Phạm vi: ${scope}\n` +
          `Loại: ${kind === 'rate_limit' ? 'Giới hạn tần suất đăng/comment (368/1390008)' : 'Hạn chế bảo mật vài ngày (368/1404112)'}\n` +
          `Nghỉ: ${hours} giờ (bài được giữ lại, không bị đánh FAILED)\n` +
          `Lỗi: ${err.slice(0, 200)}`
        ).catch(() => {});
      }
    } catch (e: any) {
      this.logger.error(`[FB Cooldown] Không lưu được cooldown ${key}: ${e.message}`);
    }
  }

  /**
   * Helper slugify chuỗi văn bản cho tracking link
   */
  private ztteam_slugify(text: string): string {
    if (!text) return '';
    return text.toString().toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-').replace(/[^\w\-]+/g, '').replace(/\-\-+/g, '-').trim();
  }

  /**
   * ZTTeam: Cron riêng biệt xử lý quy trình comment tự động 2 bước sau khi đăng bài (chạy mỗi 2 phút độc lập)
   * Bước 1: Sau 60 phút từ posted_at -> Đăng bình luận mồi:
   * "...I know you're all very curious about what happens next, so if you want to read on, leave "YES" in the comments below! 👇"
   * Bước 2: Tương tác thông minh (Smart Engagement):
   * - Trong vòng 2 tiếng (120 phút): Quét mỗi 2 phút, nếu có bất kỳ độc giả thật nào comment -> Reply ngay Part 2 + link cho họ (gửi chuông thông báo).
   * - Nếu sau 2 tiếng vẫn 0 có ai comment: Kích hoạt Fallback tự động reply vào comment mồi của Page để đảm bảo luôn có link bài viết.
   */
  @Cron('45 */2 * * * *')
  async ztteam_handleDelayedComments() {
    if (process.env.ENABLE_AUTO_CRON === 'false') return;
    if (this.isCheckingComments) {
      return;
    }
    this.isCheckingComments = true;

    try {
      const now = new Date();
      const fbCooldowns = await this.ztteam_loadFbCooldowns();

      /** Bước 1: Quét các bài viết đăng sau 60 phút nhưng chưa đăng comment mồi (comment_step = 0) */
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const step0Images = await this.prisma.ztteam_images.findMany({
        where: {
          is_posted: true,
          fb_post_id: { not: null },
          comment_step: 0,
          posted_at: { gte: oneDayAgo, lte: oneHourAgo },
          page: {
            link_mode: 'delayed_2step'
          }
        },
        include: {
          page: {
            include: { fb_account: true }
          }
        },
        take: 10
      });

      for (const img of step0Images) {
        if (!img.page?.fb_page_id || !img.fb_post_id) continue;
        if (this.ztteam_getActiveCooldown(fbCooldowns, img.page, now)) continue;

        /** Kiểm tra giãn cách thời gian an toàn nếu đã từng thử thất bại trước đó */
        if (img.post_retry_count > 0) {
          const elapsedMs = now.getTime() - new Date(img.updated_at).getTime();
          /** Lần 1 thất bại -> Chờ ít nhất 5 phút mới thử lần 2. Lần 2 thất bại -> Chờ ít nhất 10 phút mới thử lần 3. */
          const requiredWaitMs = img.post_retry_count === 1 ? 5 * 60 * 1000 : 10 * 60 * 1000;
          if (elapsedMs < requiredWaitMs) {
            const remainingMins = Math.ceil((requiredWaitMs - elapsedMs) / 60000);
            this.logger.log(`[Auto-Comment Step 1] Delay backoff active for image ${img.id} (Attempt ${img.post_retry_count}/3). Waiting ${remainingMins}m before next attempt...`);
            continue;
          }
        }

        try {
          const hookText = ztteam_getRandomHookComment(img.id);
          const res = await this.facebookService.ztteam_publishComment(
            img.page.fb_page_id,
            img.fb_post_id,
            hookText
          );

          const hookCommentId = typeof res === 'object' && res?.id ? String(res.id) : (typeof res === 'string' ? res : null);

          await this.prisma.ztteam_images.update({
            where: { id: img.id },
            data: {
              comment_step: 1,
              hook_comment_id: hookCommentId,
              hook_comment_at: new Date(),
              post_retry_count: 0, /** Reset lại về 0 khi thành công */
            }
          });

          this.logger.log(`[Auto-Comment Step 1] Posted YES hook comment for image ${img.id} (Post ${img.fb_post_id}, Comment ID: ${hookCommentId})`);
        } catch (err: any) {
          const extractedError = ztteam_extractErrorMessage(err);
          const currentRetries = (img.post_retry_count || 0) + 1;
          this.logger.error(`[Auto-Comment Step 1] Failed for image ${img.id} (Attempt ${currentRetries}/3): ${extractedError}`);

          if (currentRetries < 3) {
            /** Tự động giãn cách thời gian để thử lại ở chu kỳ tiếp theo, CHƯA báo Telegram */
            await this.prisma.ztteam_images.update({
              where: { id: img.id },
              data: {
                post_retry_count: currentRetries,
                error_log: `Lần thử ${currentRetries}/3 thất bại: ${extractedError}`,
              }
            }).catch(() => { });
            this.logger.log(`[Auto-Comment Step 1] Image ${img.id} scheduled for safe backoff retry ${currentRetries + 1}/3 after ${currentRetries === 1 ? '5' : '10'} minutes.`);
          } else {
            /** Sau 3 lần thử thất bại: Đánh dấu comment_step = 2 để kết thúc và báo Telegram */
            await this.prisma.ztteam_images.update({
              where: { id: img.id },
              data: {
                comment_step: 2,
                post_retry_count: currentRetries,
                error_log: `Lỗi comment mồi sau 3 lần thử (giãn cách an toàn 5-10 phút): ${extractedError}`,
              }
            }).catch(() => { });

            /** ZTTeam: Bắn thông báo cảnh báo lỗi bình luận Step 1 về Telegram */
            let ownerEmail = 'N/A';
            if (img.page?.fb_account?.owner_user_id) {
              const u = await this.prisma.ztteam_users.findUnique({ where: { id: img.page.fb_account.owner_user_id }, select: { email: true } });
              if (u) ownerEmail = u.email;
            }

            const alertMsg = this.telegramService.ztteam_formatAlert({
              systemName: 'Tự Động Bình Luận (Auto-Comment)',
              fanpageName: img.page?.name || 'Không rõ',
              postTitle: img.wp_post_title || 'Bài viết ảnh 2K',
              step: 'Bước 1: Đăng bình luận mồi (YES Hook Comment) dưới bài viết',
              rawError: extractedError,
              nextAction: 'Đã thử lại 3 lần (giãn cách an toàn 5-10 phút) đều thất bại. Hệ thống kết thúc quy trình để bảo vệ Fanpage.',
              memberEmail: ownerEmail,
            });
            this.telegramService.ztteam_sendMessage(alertMsg).catch(() => {});
          }
        }
      }

      /** Bước 2: Quét các bài viết đang ở comment_step = 1 (Đã đăng comment mồi, chờ độc giả tương tác hoặc fallback sau 5 tiếng) */
      const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
      const step1Images = await this.prisma.ztteam_images.findMany({
        where: {
          is_posted: true,
          comment_step: 1,
          hook_comment_id: { not: null },
          hook_comment_at: { gte: threeDaysAgo }
        },
        include: {
          page: {
            include: { fb_account: true }
          }
        },
        take: 10
      });

      for (const img of step1Images) {
        if (!img.page?.fb_page_id || !img.hook_comment_id || !img.hook_comment_at) continue;
        if (this.ztteam_getActiveCooldown(fbCooldowns, img.page, now)) continue;

        /** Kiểm tra giãn cách thời gian an toàn nếu từng thử thất bại ở Step 2 */
        if (img.post_retry_count > 0) {
          const elapsedMs = now.getTime() - new Date(img.updated_at).getTime();
          const requiredWaitMs = img.post_retry_count === 1 ? 5 * 60 * 1000 : 10 * 60 * 1000;
          if (elapsedMs < requiredWaitMs) {
            continue;
          }
        }

        try {
          const hookAgeMs = now.getTime() - new Date(img.hook_comment_at).getTime();
          const hookAgeMinutes = Math.floor(hookAgeMs / (60 * 1000));
          const isExpired5Hours = hookAgeMinutes >= 300; /** Đủ 5 tiếng (300 phút) */

          /** Chuẩn bị nội dung reply Part 2 + link bài viết */
          let replyContent = img.ai_first_comment;
          if (!replyContent || replyContent === 'NO_LINK') {
            const utmMedium = this.ztteam_slugify(img.page?.fb_account?.name || 'account');
            const utmCampaign = this.ztteam_slugify(img.page?.name || 'page');
            const trackingLink = img.wp_post_url
              ? `${img.wp_post_url}${img.wp_post_url.includes('?') ? '&' : '?'}utm_source=image&utm_medium=${utmMedium}&utm_campaign=${utmCampaign}`
              : '';
            replyContent = `Read the full story here:\n${trackingLink}`;
          }

          if (isExpired5Hours) {
            /** KỊCH BẢN 1: Đã hết 5 tiếng mà không có ai comment -> Kích hoạt Fallback tự động reply vào chính comment mồi */
            await this.facebookService.ztteam_publishComment(
              img.page.fb_page_id,
              img.hook_comment_id,
              replyContent
            );

            await this.prisma.ztteam_images.update({
              where: { id: img.id },
              data: {
                comment_step: 2,
                post_retry_count: 0,
              }
            });

            this.logger.log(`[Auto-Comment Step 2 - Fallback 5h] Replied Part 2 & Link for image ${img.id} to hook comment ${img.hook_comment_id} after ${hookAgeMinutes}m`);
            continue;
          }

          /** KỊCH BẢN 2: Trong vòng 5 tiếng -> Quét mỗi 2 phút một lần để tìm tương tác từ độc giả thật */
          if (hookAgeMinutes % 2 !== 0) {
            /** Chưa đến chu kỳ 2 phút -> Bỏ qua tick này để tiết kiệm API */
            continue;
          }

          /** Gọi Graph API lấy bình luận bài viết (Field expansion kèm reply lồng nhau) */
          const comments = await this.facebookService.ztteam_getComments(
            img.page.fb_page_id,
            img.fb_post_id || img.hook_comment_id
          );

          /** Tìm bình luận từ độc giả thật (không phải do chính Fanpage tự comment) */
          let targetCommentId: string | null = null;
          let realCommenterName = '';

          for (const comment of comments) {
            /** Kiểm tra xem comment cấp 1 có phải của độc giả thật không */
            if (comment.from?.id && comment.from.id !== img.page.fb_page_id && comment.id !== img.hook_comment_id) {
              targetCommentId = comment.id;
              realCommenterName = comment.from?.name || '';
              break;
            }

            /** Kiểm tra các sub-comments (replies) lồng bên trong comment */
            if (comment.comments?.data && Array.isArray(comment.comments.data)) {
              for (const subComment of comment.comments.data) {
                if (subComment.from?.id && subComment.from.id !== img.page.fb_page_id) {
                  targetCommentId = subComment.id;
                  realCommenterName = subComment.from?.name || '';
                  break;
                }
              }
            }

            if (targetCommentId) break;
          }

          /** Nếu tìm thấy độc giả thật bình luận -> Reply ngay cho độc giả đó! */
          if (targetCommentId) {
            await this.facebookService.ztteam_publishComment(
              img.page.fb_page_id,
              targetCommentId,
              replyContent
            );

            await this.prisma.ztteam_images.update({
              where: { id: img.id },
              data: {
                comment_step: 2,
                post_retry_count: 0,
              }
            });

            this.logger.log(`[Auto-Comment Step 2 - Smart Engagement] Found real user (${realCommenterName}) on image ${img.id}! Replied Part 2 to comment ${targetCommentId}`);
          }
        } catch (err: any) {
          const extractedError = ztteam_extractErrorMessage(err);
          const currentRetries = (img.post_retry_count || 0) + 1;
          this.logger.error(`[Auto-Comment Step 2] Failed for image ${img.id} (Attempt ${currentRetries}/3): ${extractedError}`);

          if (currentRetries < 3) {
            await this.prisma.ztteam_images.update({
              where: { id: img.id },
              data: {
                post_retry_count: currentRetries,
                error_log: `Lần thử Step 2 ${currentRetries}/3 thất bại: ${extractedError}`,
              }
            }).catch(() => { });
            this.logger.log(`[Auto-Comment Step 2] Image ${img.id} scheduled for safe backoff retry ${currentRetries + 1}/3 after ${currentRetries === 1 ? '5' : '10'} minutes.`);
          } else {
            /** Sau 3 lần thử thất bại mới kết thúc và báo Telegram */
            await this.prisma.ztteam_images.update({
              where: { id: img.id },
              data: {
                comment_step: 2,
                post_retry_count: currentRetries,
                error_log: `Lỗi reply Part 2 sau 3 lần thử (giãn cách 5-10 phút): ${extractedError}`,
              }
            }).catch(() => { });

            let ownerEmail = 'N/A';
            if (img.page?.fb_account?.owner_user_id) {
              const u = await this.prisma.ztteam_users.findUnique({ where: { id: img.page.fb_account.owner_user_id }, select: { email: true } });
              if (u) ownerEmail = u.email;
            }

            const alertMsg = this.telegramService.ztteam_formatAlert({
              systemName: 'Tự Động Bình Luận (Auto-Comment)',
              fanpageName: img.page?.name || 'Không rõ',
              postTitle: img.wp_post_title || 'Bài viết ảnh 2K',
              step: 'Bước 2: Trả lời bình luận độc giả (kèm Link bài viết Part 2)',
              rawError: extractedError,
              nextAction: 'Đã thử lại 3 lần (giãn cách an toàn 5-10 phút) đều thất bại. Hệ thống đã kết thúc quy trình.',
              memberEmail: ownerEmail,
            });
            this.telegramService.ztteam_sendMessage(alertMsg).catch(() => {});
          }
        }
      }
    } catch (error: any) {
      this.logger.error(`Error in ztteam_handleDelayedComments: ${error.message}`);
    } finally {
      this.isCheckingComments = false;
    }
  }

  /**
   * ZTTeam: Cron riêng biệt tự động quét lượt xem video và gắn link theo ngưỡng view (chạy mỗi 2 phút độc lập)
   * Không bao giờ chặn luồng xuất bản bài viết
   */
  @Cron('15 */2 * * * *')
  async ztteam_handleViewThresholdLinkInjection() {
    if (process.env.ENABLE_AUTO_CRON === 'false') return;
    if (this.isCheckingViews) {
      return;
    }
    this.isCheckingViews = true;

    try {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      // 1. Quét các video Reels đã đăng trong 7 ngày chưa được gắn link và page có link_mode = 'view_threshold'
      const pendingReels = await this.prisma.ztteam_reels.findMany({
        where: {
          is_posted: true,
          fb_post_id: { not: null },
          link_injected: false,
          posted_at: { gte: sevenDaysAgo },
          page: {
            link_mode: 'view_threshold'
          }
        },
        include: {
          page: {
            include: { fb_account: true }
          }
        },
        orderBy: [
          { last_views_checked_at: { sort: 'asc', nulls: 'first' } },
          { posted_at: 'desc' }
        ],
        take: 50
      });

      // 2. Quét các bài Image có video_url đã đăng dưới dạng video/reel trong 7 ngày
      const pendingVideoImages = await this.prisma.ztteam_images.findMany({
        where: {
          is_posted: true,
          fb_post_id: { not: null },
          video_url: { not: null },
          link_injected: false,
          posted_at: { gte: sevenDaysAgo },
          page: {
            link_mode: 'view_threshold'
          }
        },
        include: {
          page: {
            include: { fb_account: true }
          }
        },
        orderBy: [
          { last_views_checked_at: { sort: 'asc', nulls: 'first' } },
          { posted_at: 'desc' }
        ],
        take: 50
      });

      if (pendingReels.length === 0 && pendingVideoImages.length === 0) {
        return;
      }

      this.logger.log(`[View-Based Link] Checking views for ${pendingReels.length} reels and ${pendingVideoImages.length} video images...`);

      // Gom nhóm theo từng page để batch query metrics từ Facebook Graph API
      const pageReelsMap = new Map<string, { page: any; reels: any[]; images: any[] }>();

      for (const reel of pendingReels) {
        if (!reel.page?.fb_page_id) continue;
        if (!pageReelsMap.has(reel.page.id)) {
          pageReelsMap.set(reel.page.id, { page: reel.page, reels: [], images: [] });
        }
        pageReelsMap.get(reel.page.id)!.reels.push(reel);
      }

      for (const img of pendingVideoImages) {
        if (!img.page?.fb_page_id) continue;
        if (!pageReelsMap.has(img.page.id)) {
          pageReelsMap.set(img.page.id, { page: img.page, reels: [], images: [] });
        }
        pageReelsMap.get(img.page.id)!.images.push(img);
      }

      const fbCooldowns = await this.ztteam_loadFbCooldowns();

      for (const [, group] of pageReelsMap) {
        const { page, reels, images } = group;
        if (!page.page_token_encrypted || !page.fb_page_id) continue;

        const isCoolingDown = Boolean(this.ztteam_getActiveCooldown(fbCooldowns, page, now));

        // Batch lấy metrics của các video gần nhất trên fanpage
        const recentMetrics = await this.facebookService.ztteam_getPageRecentVideoMetrics(page.fb_page_id, 100);

        // Xử lý từng Reel
        for (const reel of reels) {
          await this.ztteam_processSinglePostViewThreshold(reel, page, recentMetrics, 'reel', isCoolingDown);
        }

        // Xử lý từng Image Video
        for (const img of images) {
          await this.ztteam_processSinglePostViewThreshold(img, page, recentMetrics, 'image', isCoolingDown);
        }
      }
    } catch (error: any) {
      this.logger.error(`Error in ztteam_handleViewThresholdLinkInjection: ${error.message}`);
    } finally {
      this.isCheckingViews = false;
    }
  }

  private async ztteam_processSinglePostViewThreshold(
    item: any,
    page: any,
    recentMetrics: Map<string, { views: number; description?: string }>,
    type: 'reel' | 'image',
    isCoolingDown = false
  ) {
    try {
      const postId = item.fb_post_id;
      if (!postId) return;

      let metric = recentMetrics.get(postId);
      if (!metric) {
        metric = await this.facebookService.ztteam_getVideoMetrics(page.fb_page_id, postId) || undefined;
      }

      const currentViews = metric?.views || 0;
      const targetThreshold = page.link_view_threshold || 1000;
      const targetPos = page.link_target_position || 'comment';
      const fallbackHours = page.link_fallback_hours !== undefined ? page.link_fallback_hours : 24;
      const fallbackAction = page.link_fallback_action || 'skip';

      const hoursElapsed = item.posted_at ? (Date.now() - new Date(item.posted_at).getTime()) / (1000 * 60 * 60) : 0;
      const isThresholdReached = currentViews >= targetThreshold;
      const isFallbackTimeout = fallbackHours > 0 && hoursElapsed >= fallbackHours;

      // Chuẩn bị tracking link
      const utmMedium = this.ztteam_slugify(page?.fb_account?.name || 'account');
      const utmCampaign = this.ztteam_slugify(page?.name || 'page');
      const trackingLink = item.wp_post_url
        ? `${item.wp_post_url}${item.wp_post_url.includes('?') ? '&' : '?'}utm_source=reel&utm_medium=${utmMedium}&utm_campaign=${utmCampaign}`
        : '';

      const updateData: any = {
        last_views_checked: currentViews,
        last_views_checked_at: new Date(),
      };

      if (!isCoolingDown && (isThresholdReached || (isFallbackTimeout && fallbackAction === 'inject'))) {
        const triggerReason = isThresholdReached
          ? `đạt ${currentViews} views (ngưỡng: ${targetThreshold})`
          : `fallback sau ${hoursElapsed.toFixed(1)}h (ngưỡng: ${fallbackHours}h)`;

        if (trackingLink) {
          // Gắn vào comment
          if (targetPos === 'comment' || targetPos === 'both') {
            const commentPrefixes = [
              'Read the full story here:',
              'Full details and story link:',
              'Read the full episode here:',
              'Full story available here:',
              'Continue reading the full story:'
            ];
            const prefix = commentPrefixes[Math.floor(Math.random() * commentPrefixes.length)];
            await this.facebookService.ztteam_publishComment(page.fb_page_id, postId, `${prefix} ${trackingLink}`);
          }

          // Gắn vào caption
          if (targetPos === 'caption' || targetPos === 'both') {
            const currentDesc = metric?.description || item.ai_caption || '';
            if (!currentDesc.includes(trackingLink)) {
              const updatedDesc = `${currentDesc}\n\nFull Story: ${trackingLink}`.trim();
              await this.facebookService.ztteam_updateVideoDescription(page.fb_page_id, postId, updatedDesc);
            }
          }
        }

        updateData.link_injected = true;
        updateData.link_injected_at = new Date();
        updateData.injected_views_count = currentViews;

        this.logger.log(`[View-Based Link] Injected link for ${type} ${item.id} on page ${page.name} (${triggerReason}, vị trí: ${targetPos})`);
      } else if (isFallbackTimeout && fallbackAction === 'skip') {
        updateData.link_injected = true;
        updateData.injected_views_count = currentViews;
        this.logger.log(`[View-Based Link Fallback] Post ${postId} on page ${page.name} exceeded fallback ${fallbackHours}h (${currentViews} views). Skipped injection to keep video clean.`);
      }

      // Lưu lại database
      if (type === 'reel') {
        await this.prisma.ztteam_reels.update({
          where: { id: item.id },
          data: updateData
        });
      } else {
        await this.prisma.ztteam_images.update({
          where: { id: item.id },
          data: updateData
        });
      }
    } catch (e: any) {
      const errMessage = e.response?.data?.error?.message || e.message || '';
      this.logger.error(`Error processing view threshold for post ${item.fb_post_id}: ${errMessage}`);

      const isDeadPost =
        errMessage.includes('does not exist') ||
        errMessage.includes('cannot be loaded') ||
        errMessage.includes('Missing Permissions') ||
        e.response?.status === 400 ||
        e.response?.status === 404;

      const fallbackUpdate: any = {
        last_views_checked_at: new Date(),
      };
      if (isDeadPost) {
        fallbackUpdate.link_injected = true;
        this.logger.warn(`[View-Based Link] Post ${item.fb_post_id} on page ${page.name} is inaccessible or deleted on Facebook (${errMessage}). Marked link_injected=true to release queue.`);
      }

      try {
        if (type === 'reel') {
          await this.prisma.ztteam_reels.update({
            where: { id: item.id },
            data: fallbackUpdate
          });
        } else {
          await this.prisma.ztteam_images.update({
            where: { id: item.id },
            data: fallbackUpdate
          });
        }
      } catch (dbErr: any) {
        this.logger.error(`Failed to update fallback status for post ${item.fb_post_id}: ${dbErr.message}`);
      }
    }
  }
}
