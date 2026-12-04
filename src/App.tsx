import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'motion/react';
import { Instagram, Mail, Check, X, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Heart, MessageCircle, Send, Eye, Pencil, Trash2 } from 'lucide-react';
import { TextShimmer } from './components/TextShimmer';
import ResponsiveHeroBanner from './components/ResponsiveHeroBanner';
import { LiquidMetalButton } from './components/LiquidMetalButton';
import { UnicornBackground } from './components/UnicornBackground';
import { SplineBackground } from './components/SplineBackground';
import { GlossCluster } from './components/ui/gloss-cluster';
import CardDeckCarousel from './components/ui/card-deck-carousel';
import { DraggableCardBody, DraggableCardContainer } from './components/ui/draggable-card';
import { CERTIFICATES } from './data/certificates';
// ...

// Stable per-person/device ID used for unique visitor and view counting.
// It lives in localStorage and a long-lived cookie so refreshes and repeat
// visits from the same browser never add another count, while different
// people on the same network are still counted separately.
const getOrCreateDeviceId = () => {
  let visitorId = localStorage.getItem('visitor_device_id_v2') || '';

  if (!visitorId) {
    const cookieMatch = document.cookie.match(/(?:^|;\s*)aas_visitor_v2=([^;]+)/);
    if (cookieMatch) {
      visitorId = decodeURIComponent(cookieMatch[1]);
    }
  }

  if (!visitorId) {
    visitorId = `visitor_v2_${
      window.crypto?.randomUUID
        ? window.crypto.randomUUID().replace(/-/g, '')
        : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
    }`;
  }

  localStorage.setItem('visitor_device_id_v2', visitorId);
  document.cookie = `aas_visitor_v2=${encodeURIComponent(visitorId)}; Max-Age=63072000; Path=/; SameSite=Lax${
    window.location.protocol === 'https:' ? '; Secure' : ''
  }`;

  return visitorId;
};

export default function App() {
  const [formName, setFormName] = useState<string>('');
  const [formContact, setFormContact] = useState<string>('');
  const [showForm, setShowForm] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const [investFormName, setInvestFormName] = useState<string>('');
  const [investFormContact, setInvestFormContact] = useState<string>('');
  const [investFormAmount, setInvestFormAmount] = useState<string>('');
  const [showInvestForm, setShowInvestForm] = useState<boolean>(false);
  const [isInvestSubmitted, setIsInvestSubmitted] = useState<boolean>(false);

  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [adSlide, setAdSlide] = useState<number>(0);

  const domainDescriptions: Record<string, string> = {
    software: 'Apps, websites, systems, AI',
    automata: 'Cars, planes, drones, hoverboards, robots',
    creative: 'Photography, film, art, fashion, research & design',
    science: 'Physics via calisthenics, Chemistry via food application (diet), Biology via gym application (muscle anatomy)',
    nature: 'Sustainable energy, space',
  };

  // Instagram-style Media Items State
  interface MediaItemData {
    id: string;
    src: string;
    alt: string;
    date?: string;
    caption?: string;
    location?: string;
    flag?: string;
    images?: string[];
  }

  const mediaItems: MediaItemData[] = [
    {
      id: 'moon',
      src: 'assets/moon.png',
      alt: 'Moon visual',
      date: 'Oct 22, 2026 • 5:49 PM',
      caption: 'Moon',
      location: 'Bangalore, India',
      flag: '🇮🇳',
      images: [
        'assets/moon.png',
        'assets/moon-carousel/moon-1.jpg',
        'assets/moon-carousel/moon-2.jpg',
        'assets/moon-carousel/moon-3.jpg',
        'assets/moon-carousel/moon-4.jpg',
        'assets/moon-carousel/moon-5.jpg',
        'assets/moon-carousel/moon-6.jpg',
      ],
    },
    {
      id: 'silver-emblem',
      src: 'assets/silver-emblem.png',
      alt: 'Emblem visual',
      date: 'Oct 22, 2026 • 10:55 PM',
      caption: 'Birth to Zivai zivaihq.ai.studio',
    },
    {
      id: 'sunset-balcony',
      src: 'assets/balcony-sunset.jpg',
      alt: 'Sunset balcony visual',
      date: 'Nov 20, 2026 • 5:43 PM',
      caption: 'Sunrise in Africa',
      location: 'Ghana, Accra',
      flag: '🇬🇭',
    },
    {
      id: 'city-clouds-skyline',
      src: 'assets/city-clouds-skyline.jpg',
      alt: 'Cityscape under dramatic blue sky and clouds',
      date: 'Nov 22, 2026 • 7:35 PM',
      caption: 'Blue dreamy sky of Africa',
      location: 'Ghana, Accra',
      flag: '🇬🇭',
    },
    {
      id: 'raining-accra',
      src: 'assets/raining-accra.jpg',
      alt: 'Storm clouds over Accra with rain in the distance',
      date: 'Dec 3, 2026 • 6:30 PM',
      caption: 'Raining',
      location: 'Ghana, Accra',
      flag: '🇬🇭',
    },
  ];

  // Scattered resting positions for the draggable post cards (stacked vertically on mobile).
  const postCardLayout = [
    'lg:left-0 lg:top-4 lg:-rotate-[5deg]',
    'lg:left-[19%] lg:top-[210px] lg:rotate-[4deg]',
    'lg:left-[38%] lg:top-0 lg:-rotate-[3deg]',
    'lg:left-[56%] lg:top-[190px] lg:rotate-[6deg]',
    'lg:left-[73%] lg:top-[70px] lg:-rotate-[6deg]',
  ];

  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('user_liked_posts');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [postLikes, setPostLikes] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('user_post_likes');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [postShares, setPostShares] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('user_post_shares');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [postViews, setPostViews] = useState<Record<string, number>>({});

  const [uniqueVisitors, setUniqueVisitors] = useState<number | null>(null);
  const visitorCheckStarted = useRef(false);

  interface CommentItem {
    id: string;
    text: string;
  }

  const [postComments, setPostComments] = useState<Record<string, CommentItem[]>>(() => {
    try {
      const saved = localStorage.getItem('user_post_comments');
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      const converted: Record<string, CommentItem[]> = {};
      Object.keys(parsed).forEach((k) => {
        const arr = parsed[k];
        if (Array.isArray(arr)) {
          converted[k] = arr.map((c, i) =>
            typeof c === 'string' ? { id: `local_${k}_${i}`, text: c } : c
          );
        }
      });
      return converted;
    } catch {
      return {};
    }
  });

  const [myCommentIds, setMyCommentIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('user_my_comment_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState<string>('');

  const [savedPosts, setSavedPosts] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('user_saved_posts');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [heartAnimPostId, setHeartAnimPostId] = useState<string | null>(null);
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    alt: string;
    id: string;
    images?: string[];
    index?: number;
  } | null>(null);
  const mediaClickTimeout = useRef<number | null>(null);
  const lightboxCommentInputRef = useRef<HTMLInputElement>(null);
  const [mediaSlideIndex, setMediaSlideIndex] = useState<Record<string, number>>({});
  const mediaTrackRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const postViewsCheckStarted = useRef(false);

  const GOOGLE_SCRIPT_URL = import.meta.env.VITE_GOOGLE_SHEET_URL || '';

  const syncToBackend = async (payload: { action: string; postId: string; [key: string]: any }) => {
    if (!GOOGLE_SCRIPT_URL) return;
    try {
      await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn('Sync failed:', err);
    }
  };

  const fetchGlobalStats = async () => {
    if (!GOOGLE_SCRIPT_URL) return;
    try {
      const res = await fetch(`${GOOGLE_SCRIPT_URL}?action=getAll&t=${Date.now()}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data === 'object') {
        if (data.likes) {
          setPostLikes(data.likes);
          localStorage.setItem('user_post_likes', JSON.stringify(data.likes));
        }
        if (data.shares) {
          setPostShares(data.shares);
          localStorage.setItem('user_post_shares', JSON.stringify(data.shares));
        }
        if (data.comments) {
          // Unique visitors are stored as hashed visitor IDs in the comments store.
          const visitorEntries = Array.isArray(data.comments['site-visitors-ips'])
            ? data.comments['site-visitors-ips']
            : [];
          const visitorIds = new Set<string>();
          visitorEntries.forEach((entry: any) => {
            const id = typeof entry === 'string' ? entry : entry?.id || entry?.text;
            if (typeof id === 'string' && id.startsWith('visitor_v2_')) visitorIds.add(id);
          });
          setUniqueVisitors(visitorIds.size);

          // Unique post views are stored per post as device IDs under
          // `post-views-<postId>`, so refreshes and repeat visits never inflate them.
          const viewCounts: Record<string, number> = {};
          Object.keys(data.comments).forEach((key) => {
            if (!key.startsWith('post-views-')) return;
            const list = data.comments[key];
            if (!Array.isArray(list)) return;
            const postId = key.slice('post-views-'.length);
            const ids = new Set<string>();
            list.forEach((entry: any) => {
              const id = typeof entry === 'string' ? entry : entry?.id || entry?.text;
              if (typeof id === 'string' && id.startsWith('visitor_v2_')) ids.add(id);
            });
            viewCounts[postId] = ids.size;
          });
          setPostViews(viewCounts);

          const formattedComments: Record<string, CommentItem[]> = {};
          Object.keys(data.comments).forEach((postId) => {
            if (postId === 'site-visitors-ips' || postId.startsWith('post-views-')) return;
            const list = data.comments[postId];
            if (Array.isArray(list)) {
              formattedComments[postId] = list.map((item: any, idx: number) => {
                if (typeof item === 'string') {
                  return { id: `c_${postId}_${idx}`, text: item };
                }
                return { id: item.id || `c_${postId}_${idx}`, text: item.text || '' };
              });
            }
          });
          setPostComments(formattedComments);
          localStorage.setItem('user_post_comments', JSON.stringify(formattedComments));
        }
      }
    } catch {
      // offline or silent fail
    }
  };

  // Advertising card carousel: rotate between the ad copy and the GlossCluster visual.
  // The GlossCluster slide lingers longer so its reel can play through.
  useEffect(() => {
    const delay = adSlide === 1 ? 18000 : 9000;
    const timer = window.setTimeout(() => {
      setAdSlide((slide) => (slide + 1) % 2);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [adSlide]);

  // Poll for global stats from Google Sheet / Apps Script across everyone
  useEffect(() => {
    fetchGlobalStats();
    if (!GOOGLE_SCRIPT_URL) return;
    const interval = setInterval(fetchGlobalStats, 10000);
    return () => clearInterval(interval);
  }, []);

  // Total visitors counter — one count per person/device.
  // A stable device ID is kept in localStorage and a long-lived cookie so
  // refreshes and visits from the same browser never add another count, while
  // different people on the same network are still counted separately.
  useEffect(() => {
    if (!GOOGLE_SCRIPT_URL || visitorCheckStarted.current) return;
    visitorCheckStarted.current = true;

    const registerVisitor = async () => {
      const visitorId = getOrCreateDeviceId();

      try {
        const res = await fetch(`${GOOGLE_SCRIPT_URL}?action=getAll&t=${Date.now()}`);
        const data = await res.json();
        const existing = Array.isArray(data?.comments?.['site-visitors-ips'])
          ? data.comments['site-visitors-ips']
          : [];
        const alreadyCounted = existing.some((entry: any) => {
          const id = typeof entry === 'string' ? entry : entry?.id || entry?.text;
          return id === visitorId;
        });

        if (!alreadyCounted) {
          await syncToBackend({
            action: 'comment',
            postId: 'site-visitors-ips',
            commentId: visitorId,
            // The deployed backend returns comment text only, so the visitor
            // ID is written as the text as well as the comment id.
            comment: visitorId,
          });
        }
      } catch {
        // If the check fails, do not add a possibly duplicate count.
        return;
      }

      // Refresh after the write has had time to land.
      window.setTimeout(fetchGlobalStats, 1500);
      window.setTimeout(fetchGlobalStats, 5000);
    };

    registerVisitor();
  }, []);

  // Track unique views per post — one view per person/device per post.
  // The device ID is stored once in the backend for each post, so refreshes,
  // new tabs and other browsers on the same network never inflate the count.
  useEffect(() => {
    if (!GOOGLE_SCRIPT_URL || postViewsCheckStarted.current) return;
    postViewsCheckStarted.current = true;
    let cancelled = false;

    const registerPostViews = async () => {
      const deviceId = getOrCreateDeviceId();

      try {
        const res = await fetch(`${GOOGLE_SCRIPT_URL}?action=getAll&t=${Date.now()}`);
        const data = await res.json();
        const comments = data?.comments || {};
        const viewCounts: Record<string, number> = {};
        let wrote = false;

        for (const item of mediaItems) {
          const key = `post-views-${item.id}`;
          const list = Array.isArray(comments[key]) ? comments[key] : [];
          const ids = new Set<string>();
          list.forEach((entry: any) => {
            const id = typeof entry === 'string' ? entry : entry?.id || entry?.text;
            if (typeof id === 'string' && id.startsWith('visitor_v2_')) ids.add(id);
          });

          if (!ids.has(deviceId)) {
            wrote = true;
            await syncToBackend({
              action: 'comment',
              postId: key,
              commentId: deviceId,
              comment: deviceId,
            });
            ids.add(deviceId);
          }

          viewCounts[item.id] = ids.size;
        }

        if (!cancelled) setPostViews(viewCounts);

        if (wrote) {
          window.setTimeout(fetchGlobalStats, 1500);
          window.setTimeout(fetchGlobalStats, 5000);
        }
      } catch {
        // If the check fails, leave the existing counts untouched.
      }
    };

    registerPostViews();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleLike = (id: string) => {
    setLikedPosts((prevLiked) => {
      const wasLiked = !!prevLiked[id];
      const nextLiked = !wasLiked;
      const updatedLiked = { ...prevLiked, [id]: nextLiked };
      localStorage.setItem('user_liked_posts', JSON.stringify(updatedLiked));

      setPostLikes((prevCounts) => {
        const currentCount = prevCounts[id] || 0;
        const nextCount = nextLiked ? currentCount + 1 : Math.max(0, currentCount - 1);
        const updatedCounts = { ...prevCounts, [id]: nextCount };
        localStorage.setItem('user_post_likes', JSON.stringify(updatedCounts));
        return updatedCounts;
      });

      if (nextLiked) {
        setHeartAnimPostId(id);
        setTimeout(() => setHeartAnimPostId(null), 900);
        syncToBackend({ action: 'like', postId: id });
      } else {
        syncToBackend({ action: 'unlike', postId: id });
      }

      return updatedLiked;
    });
  };

  const handleDoubleTap = (id: string) => {
    if (!likedPosts[id]) {
      handleToggleLike(id);
    } else {
      setHeartAnimPostId(id);
      setTimeout(() => setHeartAnimPostId(null), 900);
    }
  };

  const goToMediaSlide = (itemId: string, index: number) => {
    const track = mediaTrackRefs.current[itemId];
    if (track) {
      track.scrollTo({ left: track.clientWidth * index, behavior: 'smooth' });
    }
    setMediaSlideIndex((prev) => ({ ...prev, [itemId]: index }));
  };

  const handleAddComment = (id: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = (commentInputs[id] || '').trim();
    if (!text) return;

    const newCommentId = `comment_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const newCommentItem: CommentItem = { id: newCommentId, text };

    setPostComments((prev) => {
      const currentList = prev[id] || [];
      const updatedList = [...currentList, newCommentItem];
      const updated = { ...prev, [id]: updatedList };
      localStorage.setItem('user_post_comments', JSON.stringify(updated));
      return updated;
    });

    setMyCommentIds((prev) => {
      const updated = [...prev, newCommentId];
      localStorage.setItem('user_my_comment_ids', JSON.stringify(updated));
      return updated;
    });

    syncToBackend({ action: 'comment', postId: id, commentId: newCommentId, comment: text });
    setCommentInputs((prev) => ({ ...prev, [id]: '' }));
  };

  const handleStartEditComment = (commentId: string, currentText: string) => {
    setEditingCommentId(commentId);
    setEditingCommentText(currentText);
  };

  const handleSaveEditComment = (postId: string, commentId: string) => {
    const trimmed = editingCommentText.trim();
    if (!trimmed) return;

    setPostComments((prev) => {
      const currentList = prev[postId] || [];
      const updatedList = currentList.map((c) =>
        c.id === commentId ? { ...c, text: trimmed } : c
      );
      const updated = { ...prev, [postId]: updatedList };
      localStorage.setItem('user_post_comments', JSON.stringify(updated));
      return updated;
    });

    syncToBackend({ action: 'editComment', postId, commentId, newText: trimmed });
    setEditingCommentId(null);
    setEditingCommentText('');
  };

  const handleDeleteComment = (postId: string, commentId: string) => {
    setPostComments((prev) => {
      const currentList = prev[postId] || [];
      const updatedList = currentList.filter((c) => c.id !== commentId);
      const updated = { ...prev, [postId]: updatedList };
      localStorage.setItem('user_post_comments', JSON.stringify(updated));
      return updated;
    });

    setMyCommentIds((prev) => {
      const updated = prev.filter((id) => id !== commentId);
      localStorage.setItem('user_my_comment_ids', JSON.stringify(updated));
      return updated;
    });

    syncToBackend({ action: 'deleteComment', postId, commentId });
    if (editingCommentId === commentId) {
      setEditingCommentId(null);
      setEditingCommentText('');
    }
  };

  const handleToggleSave = (id: string) => {
    setSavedPosts((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      localStorage.setItem('user_saved_posts', JSON.stringify(next));
      return next;
    });
  };

  const handleShare = async (id: string) => {
    const permanentShareKey = `shared_post_permanent_${id}`;
    const alreadyShared = !!localStorage.getItem(permanentShareKey);

    if (!alreadyShared) {
      localStorage.setItem(permanentShareKey, 'true');
      setPostShares((prev) => {
        const current = prev[id] || 0;
        const updated = { ...prev, [id]: current + 1 };
        localStorage.setItem('user_post_shares', JSON.stringify(updated));
        return updated;
      });
      syncToBackend({ action: 'share', postId: id });
    }

    const shareData = {
      title: 'Abdulazeem Shaikh',
      text: 'Explore visuals by Abdulazeem Shaikh',
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        // cancelled or unsupported
      }
    }
    navigator.clipboard.writeText(window.location.href).then(() => {
      setShareFeedback('Link copied to clipboard!');
      setTimeout(() => setShareFeedback(null), 2500);
    });
  };

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 25, stiffness: 250 };
  const cursorX = useSpring(mouseX, springConfig);
  const cursorY = useSpring(mouseY, springConfig);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX + 15);
      mouseY.set(e.clientY + 15);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  const projects = [
    {
      id: 'zalt',
      title: 'Zivai',
      tagline: '',
      description: (
        <>
          <strong className="font-bold text-black/80">Your Life’s Problems, Solved.</strong>
          <br />
          The company behind your freedom.
          <br /><br />
          Home of AKRA and the products that protect your time, health &amp; money.
        </>
      ),
      color: 'from-green-500/20 to-teal-500/20'
    }
  ];

  const activeProjects = projects.filter(p => p.id === 'zalt');
  const totalVisitors = uniqueVisitors;

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.preventDefault();
    const email = 'abdulazeemshaikhbusiness@gmail.com';
    navigator.clipboard.writeText(email).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // ...
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };



  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const waitlistData = {
      type: 'waitlist',
      name: formName,
      contact: formContact,
      timestamp: new Date().toISOString()
    };
    
    try {
      const FORMSPREE_ID = 'xgodybnb';
      const endpoint = `https://formspree.io/f/${FORMSPREE_ID}`;
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'waitlist',
          name: formName,
          contact: formContact,
          _subject: `New Waitlist Signup: ${formName}`
        }),
      });
    } catch (error) {
      console.error('Submission failed:', error);
    }
    
    // Still save to localStorage as a backup
    const existingWaitlist = JSON.parse(localStorage.getItem('waitlist_responses') || '[]');
    existingWaitlist.push(waitlistData);
    localStorage.setItem('waitlist_responses', JSON.stringify(existingWaitlist));
    
    setIsSubmitted(true);
  };

  const handleInvestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const investData = {
      type: 'invest',
      name: investFormName,
      contact: investFormContact,
      amount: investFormAmount,
      timestamp: new Date().toISOString()
    };
    
    try {
      const FORMSPREE_ID = 'xgodybnb';
      const endpoint = `https://formspree.io/f/${FORMSPREE_ID}`;
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'invest',
          name: investFormName,
          contact: investFormContact,
          amount: investFormAmount,
          _subject: `New Investment Interest: ${investFormName}`
        }),
      });
    } catch (error) {
      console.error('Investment submission failed:', error);
    }
    
    const existingInvestments = JSON.parse(localStorage.getItem('investment_interest') || '[]');
    existingInvestments.push(investData);
    localStorage.setItem('investment_interest', JSON.stringify(existingInvestments));
    
    setIsInvestSubmitted(true);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20, filter: 'blur(10px)' },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: {
        type: 'spring',
        stiffness: 100,
        damping: 20,
      },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, filter: 'blur(10px)' },
    visible: {
      opacity: 1,
      filter: 'blur(0px)',
      transition: {
        duration: 0.6,
        ease: "easeOut"
      },
    },
  };



  return (
    <div className="min-h-screen w-full bg-[#FDFDFD] text-zinc-900 font-sans overflow-y-auto overflow-x-hidden flex flex-col">
      {/* Full Screen Ambient Glow */}
      <div className="fixed inset-0 pointer-events-none z-0">
      </div>

      {/* Central Content Area */}
      <main className="flex-1 min-w-0 relative flex flex-col items-center justify-start py-12 md:py-24 px-4 md:px-12 z-10">
        <motion.div
          key="default"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="w-full min-w-0 flex items-center justify-center"
        >
          <div className="flex flex-col gap-4 w-full min-w-0 max-w-7xl mx-auto items-center">
            <ResponsiveHeroBanner 
              greetingNode={
                  <div className="flex flex-col w-full min-w-0 items-center justify-center gap-1">
                    <motion.div variants={itemVariants} className="text-lg text-black/60 whitespace-nowrap">
                      <TextShimmer>
                        {`${getGreeting()}!`}
                      </TextShimmer>
                    </motion.div>
                    

                    <motion.div variants={itemVariants} className="text-sm text-black/40">
                      Abdul Azeem Shaikh
                    </motion.div>

                    <motion.div variants={itemVariants} className="text-sm text-black/40 mt-1 text-center select-none">
                      <span 
                        onMouseEnter={() => setHoveredCategory('software')} 
                        onMouseLeave={() => setHoveredCategory(null)} 
                        className="cursor-pointer hover:text-blue-600 transition-colors underline decoration-dotted underline-offset-4"
                      >
                        Software
                      </span>
                      ,{' '}
                      <span 
                        onMouseEnter={() => setHoveredCategory('automata')} 
                        onMouseLeave={() => setHoveredCategory(null)} 
                        className="cursor-pointer hover:text-amber-600 transition-colors underline decoration-dotted underline-offset-4"
                      >
                        Automata
                      </span>
                      ,{' '}
                      <span 
                        onMouseEnter={() => setHoveredCategory('creative')} 
                        onMouseLeave={() => setHoveredCategory(null)} 
                        className="cursor-pointer hover:text-purple-600 transition-colors underline decoration-dotted underline-offset-4"
                      >
                        Creative
                      </span>
                      ,{' '}
                      <span 
                        onMouseEnter={() => setHoveredCategory('science')} 
                        onMouseLeave={() => setHoveredCategory(null)} 
                        className="cursor-pointer hover:text-cyan-600 transition-colors underline decoration-dotted underline-offset-4"
                      >
                        Science
                      </span>
                      ,{' '}
                      <span 
                        onMouseEnter={() => setHoveredCategory('nature')} 
                        onMouseLeave={() => setHoveredCategory(null)} 
                        className="cursor-pointer hover:text-emerald-600 transition-colors underline decoration-dotted underline-offset-4"
                      >
                        Nature
                      </span>
                    </motion.div>

                    <motion.div variants={itemVariants} className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                      <a
                        href="https://www.instagram.com/abdulazeemshaikhh/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-black/50"
                      >
                        <Instagram size={14} strokeWidth={1.5} className="shrink-0" />
                        <span className="underline underline-offset-4">@abdulazeemshaikhh</span>
                      </a>
                      <a
                        href="https://www.instagram.com/zivaihq/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-black/50"
                      >
                        <Instagram size={14} strokeWidth={1.5} className="shrink-0" />
                        <span className="underline underline-offset-4">@zivaihq</span>
                      </a>
                      <a
                        href="https://x.com/abdulazeem_s"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-black/50"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>
                        <span className="underline underline-offset-4">@abdulazeem_s</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-black/50 cursor-pointer"
                      >
                        <Mail size={14} strokeWidth={1.5} className="shrink-0" />
                        <span className="underline underline-offset-4">abdulazeemshaikhbusiness@gmail.com</span>
                        <AnimatePresence>
                          {copied && (
                            <motion.span
                              key="check"
                              initial={{ opacity: 0, scale: 0.5 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.5 }}
                              transition={{ duration: 0.15 }}
                              className="inline-flex ml-0.5 text-green-600"
                            >
                              <Check size={14} strokeWidth={2} />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </button>
                    </motion.div>
                    
                    <motion.div 
                      variants={containerVariants}
                      className="mt-4 flex flex-wrap justify-center gap-1 sm:gap-4 w-full min-w-0 pb-8"
                    >
                      {/* Hover-revealed Domain Description Card — placed above the two cards */}
                      <AnimatePresence>
                        {hoveredCategory && domainDescriptions[hoveredCategory] && (
                          <motion.div
                            key="hovered-domain-card"
                            initial={{ opacity: 0, height: 0, y: -8 }}
                            animate={{ opacity: 1, height: 'auto', y: 0 }}
                            exit={{ opacity: 0, height: 0, y: -8 }}
                            transition={{ duration: 0.22, ease: 'easeOut' }}
                            className="w-full max-w-[936px] overflow-hidden order-1"
                          >
                            <div className="w-full bg-white border border-black/5 p-6 rounded-none text-center flex items-center justify-center min-h-[72px]">
                              <p className="text-[13px] md:text-sm font-medium text-black/80 tracking-tight leading-relaxed select-none">
                                {domainDescriptions[hoveredCategory]}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {activeProjects.filter(p => p.id === 'zalt').map((project) => (
                        <div key={project.id} className="flex flex-col gap-4 order-2 w-full md:w-[460px] md:max-w-[460px]">
                          <motion.div 
                            variants={cardVariants}
                            className={`bg-white p-6 rounded-none text-left relative group min-h-[320px] h-auto w-full transition-all duration-500 ease-in-out overflow-hidden border border-black/5`}
                          >
                            {/* Soft Gradient Background */}
                            <div className={`absolute inset-0 bg-gradient-to-br ${project.color} opacity-40 blur-3xl -z-10`} />
                            <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-white to-transparent -z-10" />

                            <div className="flex flex-col gap-6 min-h-[272px] relative z-10">
                              {/* Zalt Info */}
                              <div className="w-full flex flex-col justify-between shrink-0">
                                <div className="space-y-4">
                                  <div className="flex flex-row items-center justify-between gap-3 w-full">
                                    <div
                                      className="shrink-0 flex items-center"
                                      aria-label="Zivai"
                                    >
                                      <img
                                        src="assets/logos/zivai-logo.png"
                                        alt="Zivai"
                                        className="h-10 w-auto object-contain"
                                      />
                                    </div>
                                    <LiquidMetalButton 
                                      label="GET EARLY ACCESS"
                                      width={150}
                                      onClick={() => {
                                        window.open('https://zivai-hq.ai.studio/', '_blank');
                                      }}
                                    />
                                  </div>
                                  {project.tagline && (
                                    <h3 className="text-lg font-medium leading-tight text-black/80">
                                      {project.tagline}
                                    </h3>
                                  )}

                                  <div className="overflow-hidden">
                                    <p className="text-[11px] text-black/50 leading-relaxed font-medium mt-2">
                                      {project.description}
                                    </p>
                                  </div>

                                  {/* Sub-cards inside Zivai card: AKRA, CELESTE, and KLIN */}
                                  <div className="pt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full">
                                    {/* AKRA Card */}
                                    <a
                                      href="https://zivaihq.ai.studio/akra"
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="bg-white/40 backdrop-blur-md border border-black/10 p-3 rounded-none relative overflow-hidden text-left flex flex-col justify-between gap-2 shadow-xs hover:bg-white/60 transition-colors"
                                    >
                                      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-transparent opacity-50 blur-xl -z-10" />
                                      <div className="flex flex-col items-start gap-1.5">
                                        <img
                                          src="assets/logos/akra-mark.png"
                                          alt="AKRA"
                                          className="w-9 h-9 object-contain shrink-0"
                                        />
                                        <span className="text-xs font-bold text-black tracking-tight">
                                          AKRA
                                        </span>
                                      </div>
                                      <p className="text-[10px] text-black/55 leading-tight">
                                        The last app & AI you'll ever need
                                      </p>
                                    </a>

                                    {/* CELESTE Card */}
                                    <a
                                      href="https://zivaihq.ai.studio/celeste"
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="bg-white/40 backdrop-blur-md border border-black/10 p-3 rounded-none relative overflow-hidden text-left flex flex-col justify-between gap-2 shadow-xs hover:bg-white/60 transition-colors"
                                    >
                                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-cyan-500/10 to-transparent opacity-50 blur-xl -z-10" />
                                      <div className="flex flex-col items-start gap-1.5">
                                        <img
                                          src="assets/logos/celeste-mark.png"
                                          alt="CELESTE"
                                          className="w-9 h-9 object-contain shrink-0"
                                        />
                                        <span className="text-xs font-bold text-black tracking-tight">
                                          CELESTE
                                        </span>
                                      </div>
                                      <p className="text-[10px] text-black/55 leading-tight">
                                        A new paradigm of education
                                      </p>
                                    </a>

                                    {/* NØVA Card */}
                                    <a
                                      href="https://novamaxing.pages.dev/"
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="bg-white/40 backdrop-blur-md border border-black/10 p-3 rounded-none relative overflow-hidden text-left flex flex-col justify-between gap-2 shadow-xs hover:bg-white/60 transition-colors"
                                    >
                                      <div className="absolute inset-0 bg-gradient-to-br from-neutral-500/10 via-stone-500/10 to-transparent opacity-50 blur-xl -z-10" />
                                      <div className="flex flex-col items-start gap-1.5">
                                        <img
                                          src="assets/logos/nova-mark.png"
                                          alt="NØVA"
                                          className="w-9 h-9 object-contain shrink-0 rounded-xs"
                                        />
                                        <span className="text-xs font-bold text-black tracking-tight">
                                          NØVA
                                        </span>
                                      </div>
                                      <p className="text-[10px] text-black/55 leading-tight">
                                        Go Beyond. Simple digital services & explorations
                                      </p>
                                    </a>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        </div>
                      ))}

                      {/* Advertising space — opens Instagram DM */}
                      <div
                        className={`relative flex flex-col justify-between gap-6 order-3 md:order-3 w-full md:w-[460px] md:max-w-[460px] self-stretch min-h-[320px] p-6 border text-left transition-all duration-500 ${
                          adSlide === 0 ? 'bg-transparent border-transparent' : 'bg-white border-black/5'
                        }`}
                      >
                        <div className="absolute inset-0 overflow-hidden pointer-events-none">
                          <img
                            src="assets/clouds.png"
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
                          />
                          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-white/30 to-white/45 pointer-events-none" />

                          <AnimatePresence>
                            {adSlide === 1 && (
                              <motion.div
                                key="ad-gloss-bg"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.4, ease: 'easeOut' }}
                                className="absolute inset-0 z-0"
                              >
                                <GlossCluster
                                  wordmark="ZIVAI"
                                  number="01"
                                  background="#08080c"
                                  sequence="full"
                                  speed={1}
                                  markSrc="assets/logos/zivai-mark.png"
                                  className="h-full w-full"
                                />
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Slide dots — outside the card, vertically on the right */}
                        <div className="absolute -right-2 top-1/2 translate-x-full -translate-y-1/2 flex flex-col items-center z-20">
                          {[0, 1].map((index) => (
                            <button
                              key={`ad-dot-${index}`}
                              type="button"
                              onClick={() => setAdSlide(index)}
                              aria-label={`Show advertising slide ${index + 1}`}
                              aria-pressed={adSlide === index}
                              className="group flex items-center justify-center w-4 h-4 cursor-pointer"
                            >
                              <span
                                className={`block w-1.5 rounded-full transition-all duration-200 ${
                                  adSlide === index
                                    ? 'h-4 bg-black/70'
                                    : 'h-1.5 bg-black/25 group-hover:bg-black/50'
                                }`}
                              />
                            </button>
                          ))}
                        </div>

                        {adSlide === 0 && (
                          <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-5 text-center pointer-events-none">
                            <p className="max-w-[92%] text-[15px] font-medium leading-relaxed text-black">
                              {'Welcome to The Living Pixel, a premium, interactive place to advertise your brand. This is a lease high-engagement real estate where your brand can create living, breathing digital installations so people can feel your brand.'
                                .split(' ')
                                .map((word, index, all) => (
                                  <motion.span
                                    key={`${word}-${index}`}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.4, delay: index * 0.035, ease: 'easeOut' }}
                                    className="inline-block"
                                  >
                                    {word}{index < all.length - 1 ? '\u00A0' : ''}
                                  </motion.span>
                                ))}
                            </p>

                            <div className="pointer-events-auto">
                              <LiquidMetalButton
                                label="Feature your brand here"
                                width={190}
                                onClick={() => {
                                  window.open('https://ig.me/m/abdulazeemshaikhh', '_blank');
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Clean Visual Media Feed — below the certificates */}
                      <section className="w-full max-w-[976px] mt-4 order-5 sm:order-5 min-w-0">
                        <DraggableCardContainer className="relative flex w-full flex-col items-center gap-12 px-2 lg:block lg:h-[780px] lg:px-0">
                          {mediaItems.map((item, index) => {
                            const isLiked = !!likedPosts[item.id];
                          const likes = postLikes[item.id] || 0;
                          const shares = postShares[item.id] || 0;
                          const views = postViews[item.id] || 0;
                          const comments = postComments[item.id] || [];
                          const isHeartAnim = heartAnimPostId === item.id;
                          const isCommenting = activeCommentPostId === item.id;
                          const currentInput = commentInputs[item.id] || '';
                          const slides = item.images && item.images.length > 0 ? item.images : [item.src];
                          const isCarousel = slides.length > 1;
                          const slideIndex = Math.min(mediaSlideIndex[item.id] || 0, slides.length - 1);

                          return (
                            <DraggableCardBody
                              key={item.id}
                              style={{ touchAction: 'pan-y' }}
                              className={`group flex w-full max-w-[320px] min-h-0 cursor-grab flex-col overflow-visible rounded-xl bg-white p-2.5 text-left shadow-xl active:cursor-grabbing hover:z-50 focus-within:z-50 lg:absolute lg:mx-0 lg:w-[264px] lg:max-w-none ${postCardLayout[index] ?? ''}`}
                            >
                              {/* Media Image with Double-Tap to Like (Adaptive natural aspect ratio, no container constraints) */}
                              <div className="relative inline-block">
                                <div 
                                  className="relative z-10 inline-block overflow-hidden cursor-pointer select-none"
                                onClick={() => {
                                  if (mediaClickTimeout.current !== null) return;
                                  mediaClickTimeout.current = window.setTimeout(() => {
                                    mediaClickTimeout.current = null;
                                    setLightboxImage({
                                      src: isCarousel ? slides[slideIndex] : item.src,
                                      alt: item.alt,
                                      id: item.id,
                                      images: isCarousel ? slides : undefined,
                                      index: isCarousel ? slideIndex : undefined,
                                    });
                                  }, 220);
                                }}
                                onDoubleClick={() => {
                                  if (mediaClickTimeout.current !== null) {
                                    window.clearTimeout(mediaClickTimeout.current);
                                    mediaClickTimeout.current = null;
                                  }
                                  handleDoubleTap(item.id);
                                }}
                              >
                                {isCarousel ? (
                                  <div className="relative w-full">
                                    <div
                                      ref={(el) => {
                                        mediaTrackRefs.current[item.id] = el;
                                      }}
                                      onScroll={(e) => {
                                        const track = e.currentTarget;
                                        const idx = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
                                        setMediaSlideIndex((prev) =>
                                          prev[item.id] === idx ? prev : { ...prev, [item.id]: idx }
                                        );
                                      }}
                                      className="no-scrollbar flex overflow-x-auto snap-x snap-mandatory w-full aspect-[4/5]"
                                    >
                                      {slides.map((src, idx) => (
                                        <div
                                          key={`${item.id}-${idx}`}
                                          className="w-full h-full shrink-0 snap-start flex items-center justify-center"
                                        >
                                          <img
                                            src={src}
                                            alt={`${item.alt} ${idx + 1}`}
                                            draggable={false}
                                            className="w-full h-full object-contain block pointer-events-none"
                                          />
                                        </div>
                                      ))}
                                    </div>

                                    <button
                                      type="button"
                                      aria-label="Previous image"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        goToMediaSlide(item.id, (slideIndex - 1 + slides.length) % slides.length);
                                      }}
                                      className="absolute left-1.5 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-7 h-7 rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-black/65 transition-colors active:scale-90"
                                    >
                                      <ChevronLeft size={16} strokeWidth={2} />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label="Next image"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        goToMediaSlide(item.id, (slideIndex + 1) % slides.length);
                                      }}
                                      className="absolute right-1.5 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-7 h-7 rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-black/65 transition-colors active:scale-90"
                                    >
                                      <ChevronRight size={16} strokeWidth={2} />
                                    </button>

                                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1">
                                      {slides.map((_, idx) => (
                                        <button
                                          key={`dot-${item.id}-${idx}`}
                                          type="button"
                                          aria-label={`Go to image ${idx + 1}`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            goToMediaSlide(item.id, idx);
                                          }}
                                          className={`h-1.5 rounded-full transition-all duration-200 ${
                                            idx === slideIndex ? 'w-3.5 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/75'
                                          }`}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                ) : (
                                  <img 
                                    src={item.src} 
                                    alt={item.alt} 
                                    className="w-full h-auto object-contain block pointer-events-none" 
                                  />
                                )}

                                {/* Heart burst on double-tap */}
                                <AnimatePresence>
                                  {isHeartAnim && (
                                    <motion.div 
                                      initial={{ scale: 0, opacity: 0 }}
                                      animate={{ scale: [0, 1.25, 1], opacity: [0, 1, 0] }}
                                      exit={{ scale: 0.8, opacity: 0 }}
                                      transition={{ duration: 0.8, ease: "easeOut" }}
                                      className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
                                    >
                                      <Heart size={52} className="fill-white text-white drop-shadow-md" />
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>

                              {/* Location tag — vertical pill attached outside the post's bottom-right edge, sliding out from behind the image */}
                              {item.location && (
                                <div className="pointer-events-none absolute bottom-3 left-full z-0 -translate-x-2 opacity-0 transition-all duration-500 ease-out group-hover:translate-x-0 group-hover:opacity-100 max-sm:translate-x-0 max-sm:opacity-100">
                                  <div className="flex flex-col items-center gap-2 rounded-r-[8px] bg-neutral-100 px-1.5 py-2 whitespace-nowrap select-none">
                                    {item.flag && <span className="text-[10px] leading-none">{item.flag}</span>}
                                    <span
                                      className="text-[9px] font-medium tracking-tight text-black/70"
                                      style={{ writingMode: 'vertical-rl' }}
                                    >
                                      {item.location}
                                    </span>
                                  </div>
                                </div>
                              )}
                              </div>

                              {/* Buttons starting directly flush with the image left edge */}
                              <div className="pt-1 flex flex-col gap-0 w-full">
                                {/* Date & Time Added */}
                                {item.date && (
                                  <div className="text-[9px] text-black/35 font-medium tracking-tight select-none leading-tight">
                                    {item.date}
                                  </div>
                                )}

                                {/* Description / Caption (flush with date & image) */}
                                {item.caption && (
                                  <div className="text-left select-none leading-snug">
                                    <p className="text-[11px] font-semibold text-black/85 tracking-tight">
                                      {item.caption}
                                    </p>
                                  </div>
                                )}

                                <div className="flex items-center gap-2.5 pt-1.5">
                                  {/* Heart Button with like count beside it */}
                                  <button 
                                    onClick={() => handleToggleLike(item.id)}
                                    aria-label="Like post"
                                    className="flex items-center gap-1 text-black hover:text-red-500 transition-colors cursor-pointer active:scale-90 duration-150 p-0 border-none bg-transparent"
                                  >
                                    <Heart 
                                      size={17} 
                                      strokeWidth={1.8}
                                      className={`transition-all duration-200 ${isLiked ? 'fill-red-500 text-red-500 scale-110' : ''}`} 
                                    />
                                    {likes > 0 && (
                                      <span className="text-[11px] font-medium text-black/70 leading-none">
                                        {likes}
                                      </span>
                                    )}
                                  </button>

                                  {/* Comment Button (toggles typing bar) */}
                                  <button 
                                    onClick={() => setActiveCommentPostId((prev) => prev === item.id ? null : item.id)}
                                    aria-label="Comment on post"
                                    className="flex items-center gap-1 text-black hover:text-black/60 transition-colors cursor-pointer active:scale-90 duration-150 p-0 border-none bg-transparent"
                                  >
                                    <MessageCircle 
                                      size={17} 
                                      strokeWidth={1.8}
                                    />
                                    {comments.length > 0 && (
                                      <span className="text-[11px] font-medium text-black/70 leading-none">
                                        {comments.length}
                                      </span>
                                    )}
                                  </button>

                                  {/* Share Button with share count beside it */}
                                  <button 
                                    onClick={() => handleShare(item.id)}
                                    aria-label="Share post"
                                    className="flex items-center gap-1 text-black hover:text-black/60 transition-colors cursor-pointer active:scale-90 duration-150 p-0 border-none bg-transparent"
                                  >
                                    <Send 
                                      size={16} 
                                      strokeWidth={1.8}
                                      className="-rotate-12" 
                                    />
                                    {shares > 0 && (
                                      <span className="text-[11px] font-medium text-black/70 leading-none">
                                        {shares}
                                      </span>
                                    )}
                                  </button>

                                  {/* Views Icon with count beside it, positioned beside Share */}
                                  <div className="flex items-center gap-1 text-black/45 ml-0.5" title={`${views} views`}>
                                    <Eye size={16} strokeWidth={1.8} className="text-black/55" />
                                    <span className="text-[11px] font-medium text-black/60 leading-none">
                                      {views}
                                    </span>
                                  </div>
                                </div>

                                {/* Share confirmation toast */}
                                <AnimatePresence>
                                  {shareFeedback && (
                                    <motion.div 
                                      initial={{ opacity: 0, y: -4 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      exit={{ opacity: 0, y: -4 }}
                                      className="text-[10px] font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-200 self-start"
                                    >
                                      ✓ {shareFeedback}
                                    </motion.div>
                                  )}
                                </AnimatePresence>

                                {/* Comments List (adaptive dynamic width and corner-radius based on text length + edit/delete for author) */}
                                {comments.length > 0 && (
                                  <div className="flex flex-col items-start gap-1.5 pt-1 w-full">
                                    {comments.map((comm) => {
                                      const isLong = comm.text.length > 35;
                                      const isMyComment = myCommentIds.includes(comm.id);
                                      const isEditing = editingCommentId === comm.id;

                                      if (isEditing) {
                                        return (
                                          <div key={comm.id} className="w-full flex flex-col gap-1.5 bg-black/[0.03] border border-black/10 rounded-2xl p-2.5">
                                            <input
                                              type="text"
                                              value={editingCommentText}
                                              onChange={(e) => setEditingCommentText(e.target.value)}
                                              className="text-[11px] bg-white border border-black/10 rounded-full px-2.5 py-1 text-black outline-none w-full"
                                              autoFocus
                                            />
                                            <div className="flex items-center justify-end gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setEditingCommentId(null);
                                                  setEditingCommentText('');
                                                }}
                                                className="text-[10px] text-black/50 hover:text-black px-2 py-0.5 rounded-full"
                                              >
                                                Cancel
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleSaveEditComment(item.id, comm.id)}
                                                disabled={!editingCommentText.trim()}
                                                className="text-[10px] font-medium bg-black text-white px-2.5 py-0.5 rounded-full disabled:opacity-30"
                                              >
                                                Save
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      }

                                      return (
                                        <div 
                                          key={comm.id} 
                                          className={`group relative text-[11px] text-black/85 bg-black/[0.04] border border-black/5 px-3 py-1.5 w-fit max-w-full break-words leading-tight flex items-center gap-1.5 ${
                                            isLong ? 'rounded-[14px]' : 'rounded-full'
                                          }`}
                                        >
                                          <span>{comm.text}</span>
                                          {isMyComment && (
                                            <span className="inline-flex items-center gap-1 ml-1 opacity-70 group-hover:opacity-100 transition-opacity">
                                              <button
                                                type="button"
                                                onClick={() => handleStartEditComment(comm.id, comm.text)}
                                                className="text-black/40 hover:text-black transition-colors p-0.5"
                                                title="Edit comment"
                                              >
                                                <Pencil size={10} />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleDeleteComment(item.id, comm.id)}
                                                className="text-black/40 hover:text-red-500 transition-colors p-0.5"
                                                title="Delete comment"
                                              >
                                                <Trash2 size={10} />
                                              </button>
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Fully Rounded Typing Bar (Opens on clicking comment icon) */}
                                {isCommenting && (
                                  <form 
                                    onSubmit={(e) => handleAddComment(item.id, e)} 
                                    className="w-full min-w-[170px] flex items-center bg-black/[0.03] border border-black/10 rounded-full px-3 py-1.5 mt-1 focus-within:border-black/25 transition-colors"
                                  >
                                    <input 
                                      type="text" 
                                      value={currentInput}
                                      onChange={(e) => setCommentInputs((prev) => ({ ...prev, [item.id]: e.target.value }))}
                                      placeholder="Write a comment..."
                                      className="flex-1 min-w-0 text-[11px] bg-transparent border-none outline-none text-black placeholder:text-black/35"
                                      autoFocus
                                    />
                                    <button 
                                      type="submit"
                                      disabled={!currentInput.trim()}
                                      className="text-[11px] font-semibold text-black disabled:text-black/20 hover:opacity-70 cursor-pointer disabled:cursor-not-allowed transition-opacity ml-1.5 shrink-0"
                                    >
                                      Post
                                    </button>
                                  </form>
                                )}
                              </div>
                            </DraggableCardBody>
                          );
                        })}
                        </DraggableCardContainer>
                      </section>

                      {/* Card Deck Carousel — below the media posts */}
                      <section className="w-full max-w-[976px] mt-12 order-5 sm:order-5 min-w-0">
                        <div className="flex items-center gap-2.5 w-full mb-4">
                          <h2 className="text-sm font-bold tracking-tight text-black">Certificates ({CERTIFICATES.length})</h2>
                        </div>
                        <div className="w-full relative">
                          <CardDeckCarousel
                            slides={CERTIFICATES.map(c => ({
                              title: c.title,
                              caption: c.issuer,
                              image: c.preview
                            }))}
                            aspect="1.414 / 1"
                            height="480px"
                            cardWidth="min(88vw, 420px)"
                            scatter={7}
                            autoplay={4500}
                          />
                        </div>
                      </section>

                    </motion.div>

                  </div>
              }
            />
          </div>

          <AnimatePresence>
            {hoveredCategory && (
              <motion.div
                style={{
                  position: 'fixed',
                  left: 0,
                  top: 0,
                  x: cursorX,
                  y: cursorY,
                  pointerEvents: 'none',
                  zIndex: 9999,
                }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                className="text-3xl filter drop-shadow-md select-none"
              >
                {hoveredCategory === 'software' && '💻'}
                {hoveredCategory === 'automata' && '⚙️'}
                {hoveredCategory === 'creative' && '🎨'}
                {hoveredCategory === 'science' && '🔬'}
                {hoveredCategory === 'nature' && '🌿'}
              </motion.div>
            )}

            {(showForm || showInvestForm) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  setShowForm(false);
                  setShowInvestForm(false);
                }}
                className="fixed inset-0 bg-black/20 backdrop-blur-[2px] z-[90]"
              />
            )}

            {showForm && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, filter: 'blur(10px)', x: '-50%', y: '-50%' }}
                  animate={{ scale: 1, opacity: 1, filter: 'blur(0px)', x: '-50%', y: '-50%' }}
                  exit={{ scale: 0.9, opacity: 0, filter: 'blur(10px)', x: '-50%', y: '-50%' }}
                  transition={{ type: "spring", damping: 25, stiffness: 200 }}
                  className="fixed left-1/2 top-1/2 w-full max-w-[360px] bg-white border border-black/5 z-[100] p-8 rounded-[32px] flex flex-col shadow-2xl shadow-black/10"
                >
                  <button 
                    onClick={() => setShowForm(false)}
                    className="absolute top-6 right-6 text-black/20 hover:text-black transition-colors"
                  >
                    <X size={20} />
                  </button>
                  <div className="mt-2" />

                {isSubmitted ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="py-8 flex flex-col items-center justify-center text-center gap-3"
                  >
                    <div className="w-12 h-12 rounded-full bg-black/5 flex items-center justify-center mb-2">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200, damping: 10, delay: 0.2 }}
                      >
                        <svg className="w-6 h-6 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </motion.div>
                    </div>
                    <h3 className="text-xl text-black">Thank you</h3>
                  </motion.div>
                ) : (
                  <motion.form 
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    onSubmit={handleWaitlistSubmit}
                    className="flex flex-col gap-3"
                  >
                    <motion.div variants={itemVariants} className="flex flex-col gap-1.5 text-left">
                      <label className="text-xs text-black/40">
                        Name
                      </label>
                      <div className="relative w-full">
                        <input 
                          type="text" 
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          placeholder="Full name or first name"
                          className="w-full bg-black/5 border border-black/5 rounded-full px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black/5 text-black text-sm placeholder:text-black/20 placeholder:text-[11px] transition-all" 
                        />
                      </div>
                    </motion.div>
                
                    <motion.div variants={itemVariants} className="flex flex-col gap-1.5 text-left">
                      <label className="text-xs text-black/40">
                        Contact
                      </label>
                      <div className="relative w-full">
                        <textarea 
                          rows={3}
                          value={formContact}
                          onChange={(e) => setFormContact(e.target.value)}
                          placeholder="Email, Socials and/or Phone number"
                          className="w-full bg-black/5 border border-black/5 rounded-[18px] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black/5 text-black text-sm placeholder:text-black/20 placeholder:text-[11px] transition-all resize-none" 
                        />
                      </div>
                    </motion.div>
                    
                    <motion.div variants={itemVariants} className="mt-0.5 flex justify-center">
                      <button 
                        type="submit"
                        disabled={!formName.trim() || !formContact.trim()}
                        className="px-8 py-2.5 bg-black text-white rounded-full text-sm hover:bg-black/90 transition-all disabled:opacity-20 disabled:cursor-not-allowed active:scale-95"
                      >
                        Join waitlist
                      </button>
                    </motion.div>
                  </motion.form>
                )}
              </motion.div>
            )}



            {showInvestForm && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, filter: 'blur(10px)', x: '-50%', y: '-50%' }}
                  animate={{ scale: 1, opacity: 1, filter: 'blur(0px)', x: '-50%', y: '-50%' }}
                  exit={{ scale: 0.9, opacity: 0, filter: 'blur(10px)', x: '-50%', y: '-50%' }}
                  transition={{ type: "spring", damping: 25, stiffness: 200 }}
                  className="fixed left-1/2 top-1/2 w-full max-w-[360px] bg-white border border-black/5 z-[100] p-8 rounded-[32px] flex flex-col shadow-2xl shadow-black/10"
                >
                  <button 
                    onClick={() => setShowInvestForm(false)}
                    className="absolute top-6 right-6 text-black/20 hover:text-black transition-colors"
                  >
                    <X size={20} />
                  </button>
                  <div className="mt-2" />

                {isInvestSubmitted ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="py-8 flex flex-col items-center justify-center text-center gap-3"
                  >
                    <div className="w-12 h-12 rounded-full bg-black/5 flex items-center justify-center mb-2">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200, damping: 10, delay: 0.2 }}
                      >
                        <svg className="w-6 h-6 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </motion.div>
                    </div>
                    <h3 className="text-xl text-black">Interest received</h3>
                    <p className="text-xs text-black/40">We'll reach out soon.</p>
                  </motion.div>
                ) : (
                  <motion.form 
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    onSubmit={handleInvestSubmit}
                    className="flex flex-col gap-3"
                  >
                    <div className="mb-1">
                      <h3 className="text-sm font-bold text-black">Investment Interest</h3>
                      <p className="text-[10px] text-black/40">Help us build the future.</p>
                    </div>

                    <motion.div variants={itemVariants} className="flex flex-col gap-1.5 text-left">
                      <label className="text-xs text-black/40">
                        Full Name
                      </label>
                      <div className="relative w-full">
                        <input 
                          type="text" 
                          value={investFormName}
                          onChange={(e) => setInvestFormName(e.target.value)}
                          placeholder="Full Name"
                          className="w-full bg-black/5 border border-black/5 rounded-full px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black/5 text-black text-sm placeholder:text-black/20 placeholder:text-[11px] transition-all" 
                        />
                      </div>
                    </motion.div>
                
                    <motion.div variants={itemVariants} className="flex flex-col gap-1.5 text-left">
                      <label className="text-xs text-black/40">
                        Contact
                      </label>
                      <div className="relative w-full">
                        <textarea 
                          rows={3}
                          value={investFormContact}
                          onChange={(e) => setInvestFormContact(e.target.value)}
                          placeholder="Email, Socials and/or Phone number"
                          className="w-full bg-black/5 border border-black/5 rounded-[18px] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black/5 text-black text-sm placeholder:text-black/20 placeholder:text-[11px] transition-all resize-none" 
                        />
                      </div>
                    </motion.div>

                    <motion.div variants={itemVariants} className="flex flex-col gap-1.5 text-left">
                      <label className="text-xs text-black/40">
                        Target Amount
                      </label>
                      <div className="relative w-full">
                        <input 
                          type="text" 
                          value={investFormAmount}
                          onChange={(e) => setInvestFormAmount(e.target.value)}
                          placeholder="e.g. $10k, $50k..."
                          className="w-full bg-black/5 border border-black/5 rounded-full px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black/5 text-black text-sm placeholder:text-black/20 placeholder:text-[11px] transition-all" 
                        />
                      </div>
                    </motion.div>
                    
                    <motion.div variants={itemVariants} className="mt-0.5 flex justify-center">
                      <button 
                        type="submit"
                        disabled={!investFormName.trim() || !investFormContact.trim()}
                        className="px-8 py-2.5 bg-black text-white rounded-full text-sm hover:bg-black/90 transition-all disabled:opacity-20 disabled:cursor-not-allowed active:scale-95"
                      >
                        Submit Interest
                      </button>
                    </motion.div>
                  </motion.form>
                )}
              </motion.div>
            )}

            {/* Big Image Lightbox Pop-up */}
            {lightboxImage && (() => {
              const lbId = lightboxImage.id;
              const lbLikes = postLikes[lbId] || 0;
              const lbIsLiked = !!likedPosts[lbId];
              const lbComments = postComments[lbId] || [];
              const lbShares = postShares[lbId] || 0;
              const lbViews = postViews[lbId] || 0;
              const lbImages = lightboxImage.images || [];
              const lbIndex = lightboxImage.index ?? 0;
              const lbItem = mediaItems.find((item) => item.id === lbId);
              const lbInput = commentInputs[lbId] || '';
              const changeLightboxSlide = (dir: number) => {
                if (lbImages.length < 2) return;
                const next = (lbIndex + dir + lbImages.length) % lbImages.length;
                setLightboxImage({ ...lightboxImage, src: lbImages[next], index: next });
              };
              return (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setLightboxImage(null)}
                  className="fixed inset-0 bg-black/85 backdrop-blur-md z-[120] flex items-center justify-center p-4 sm:p-8 cursor-zoom-out"
                >
                  <button
                    onClick={() => setLightboxImage(null)}
                    className="absolute top-4 right-4 sm:top-6 sm:right-6 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-2.5 rounded-full transition-all duration-200 z-10"
                    aria-label="Close full view"
                  >
                    <X size={22} />
                  </button>

                  {/* The full post card, enlarged */}
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                    onClick={(e) => e.stopPropagation()}
                    className="relative flex w-full max-w-[420px] max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl cursor-default"
                  >
                    {/* Image */}
                    <div className="relative flex shrink-0 items-center justify-center bg-neutral-100">
                      <img
                        src={lightboxImage.src}
                        alt={lightboxImage.alt}
                        className="max-h-[48vh] w-full object-contain select-none"
                      />

                      {lbImages.length > 1 && (
                        <>
                          <button
                            type="button"
                            aria-label="Previous image"
                            onClick={() => changeLightboxSlide(-1)}
                            className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-9 h-9 rounded-full bg-black/50 text-white backdrop-blur-sm hover:bg-black/70 transition-colors active:scale-90"
                          >
                            <ChevronLeft size={20} strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            aria-label="Next image"
                            onClick={() => changeLightboxSlide(1)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-9 h-9 rounded-full bg-black/50 text-white backdrop-blur-sm hover:bg-black/70 transition-colors active:scale-90"
                          >
                            <ChevronRight size={20} strokeWidth={2} />
                          </button>
                          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                            {lbImages.map((_, idx) => (
                              <button
                                key={`lb-dot-${idx}`}
                                type="button"
                                aria-label={`Go to image ${idx + 1}`}
                                onClick={() => setLightboxImage({ ...lightboxImage, src: lbImages[idx], index: idx })}
                                className={`h-1.5 rounded-full transition-all duration-200 ${
                                  idx === lbIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'
                                }`}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Card details + comments */}
                    <div className="flex min-h-0 flex-col gap-2.5 overflow-y-auto p-4">
                      {lbItem?.date && (
                        <div className="text-[10px] text-black/35 font-medium tracking-tight select-none leading-tight">
                          {lbItem.date}
                        </div>
                      )}

                      {lbItem?.caption && (
                        <p className="text-[15px] font-semibold text-black/85 tracking-tight leading-snug">
                          {lbItem.caption}
                        </p>
                      )}

                      {lbItem?.location && (
                        <div className="flex items-center gap-1.5 self-start rounded-full bg-neutral-100 px-2.5 py-1">
                          {lbItem.flag && <span className="text-[10px] leading-none">{lbItem.flag}</span>}
                          <span className="text-[10px] font-medium tracking-tight text-black/60">{lbItem.location}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-4 pt-0.5">
                        <button
                          onClick={() => handleToggleLike(lbId)}
                          aria-label="Like"
                          className="flex items-center gap-1 text-black hover:text-red-500 transition-colors cursor-pointer active:scale-90 duration-150 p-0 border-none bg-transparent"
                        >
                          <Heart size={19} strokeWidth={1.8} className={lbIsLiked ? 'fill-red-500 text-red-500 scale-110' : ''} />
                          {lbLikes > 0 && <span className="text-[11px] font-medium text-black/70 leading-none">{lbLikes}</span>}
                        </button>

                        <button
                          onClick={() => lightboxCommentInputRef.current?.focus()}
                          aria-label="Comment"
                          className="flex items-center gap-1 text-black hover:text-black/60 transition-colors cursor-pointer active:scale-90 duration-150 p-0 border-none bg-transparent"
                        >
                          <MessageCircle size={19} strokeWidth={1.8} />
                          {lbComments.length > 0 && <span className="text-[11px] font-medium text-black/70 leading-none">{lbComments.length}</span>}
                        </button>

                        <button
                          onClick={() => handleShare(lbId)}
                          aria-label="Share"
                          className="flex items-center gap-1 text-black hover:text-black/60 transition-colors cursor-pointer active:scale-90 duration-150 p-0 border-none bg-transparent"
                        >
                          <Send size={18} strokeWidth={1.8} className="-rotate-12" />
                          {lbShares > 0 && <span className="text-[11px] font-medium text-black/70 leading-none">{lbShares}</span>}
                        </button>

                        <div className="flex items-center gap-1 text-black/45 ml-0.5" title={`${lbViews} views`}>
                          <Eye size={18} strokeWidth={1.8} className="text-black/55" />
                          <span className="text-[11px] font-medium text-black/60 leading-none">{lbViews}</span>
                        </div>
                      </div>

                      <div className="mt-1 border-t border-black/10 pt-3">
                        <div className="text-[11px] font-semibold text-black/60">
                          Comments{lbComments.length > 0 ? ` (${lbComments.length})` : ''}
                        </div>

                        <div className="mt-2 flex max-h-[17vh] flex-col items-start gap-1.5 overflow-y-auto pr-1">
                          {lbComments.length === 0 ? (
                            <p className="text-[11px] text-black/35">No comments yet.</p>
                          ) : (
                            lbComments.map((comm) => (
                              <div
                                key={comm.id}
                                className="text-[11px] text-black/85 bg-black/[0.04] border border-black/5 px-3 py-1.5 w-fit max-w-full break-words leading-tight rounded-[14px]"
                              >
                                {comm.text}
                              </div>
                            ))
                          )}
                        </div>

                        <form
                          onSubmit={(e) => handleAddComment(lbId, e)}
                          className="mt-2 flex w-full items-center bg-black/[0.03] border border-black/10 rounded-full px-3 py-1.5 focus-within:border-black/25 transition-colors"
                        >
                          <input
                            ref={lightboxCommentInputRef}
                            type="text"
                            value={lbInput}
                            onChange={(e) => setCommentInputs((prev) => ({ ...prev, [lbId]: e.target.value }))}
                            placeholder="Write a comment..."
                            className="flex-1 min-w-0 text-[11px] bg-transparent border-none outline-none text-black placeholder:text-black/35"
                          />
                          <button
                            type="submit"
                            disabled={!lbInput.trim()}
                            className="text-[11px] font-semibold text-black disabled:text-black/20 hover:opacity-70 cursor-pointer disabled:cursor-not-allowed transition-opacity ml-1.5 shrink-0"
                          >
                            Post
                          </button>
                        </form>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              );
            })()}
          </AnimatePresence>
        </motion.div>
      </main>

      {/* Total visitors — bottom edge of the website */}
      <footer className="w-full flex justify-end pr-2 pb-2 z-10 shrink-0">
        <div
          className="flex items-center gap-1.5 text-black/45 select-none"
          title="Total visitors to this website"
        >
          <span className="text-[10px] font-semibold text-black/70 tabular-nums">
            {typeof totalVisitors === 'number' ? totalVisitors.toLocaleString('en-US') : '—'}
          </span>
          <span className="text-[10px] text-black/40">visitors</span>
        </div>
      </footer>

      {/* Background Ambient Glow removed */}
    </div>
  );
}
