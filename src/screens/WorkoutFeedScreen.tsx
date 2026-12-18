import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Alert,
  RefreshControl,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { C, R } from '../theme';
import { WorkoutFeedPost, WorkoutLog } from '../data/types';
const MOCK_FEED_POSTS: WorkoutFeedPost[] = [];
import { filterActivePosts, convertSessionToFeedPost } from '../lib/feedUtils';
import { usePullToRefresh } from '../hooks/usePullToRefresh';
import { fetchMyLatestGymId } from '../lib/db/feedPosts';
import { invalidateActiveFeedPostsCache } from '../data/feedPostsCache';
import { fetchActiveFeedPosts } from '../lib/db/feedPosts';
import { fetchSplitConfig } from '../lib/db/splitRoutine';
import { getTodayTarget, toEnMuscle } from '../lib/splitUtils';
import { fetchWorkoutLogs } from '../lib/db/workouts';
import { useAuth } from '../context/AuthContext';
import { perfStart, perfEnd } from '../lib/perf';
import GymDetailModal from './flow/GymDetailModal';
import MachineDetailModal from './flow/MachineDetailModal';
import FeedDetailModal from '../components/feed/FeedDetailModal';
import HomeGymRow from '../components/feed/HomeGymRow';
import HomeGymPickerModal from '../components/feed/HomeGymPickerModal';
import { setManualHomeGym } from '../lib/homeGym';
import { useHomeGymFeed } from '../hooks/useHomeGymFeed';
import { useNearbyFeed } from '../hooks/useNearbyFeed';
import LocationPermissionPrompt from '../components/feed/LocationPermissionPrompt';
import { MACHINES } from '../data';
import { getOunwanImageSources } from '../lib/photoImageUrl';
import { publicNickname } from '../lib/displayName';
import FallbackImage from '../components/common/FallbackImage';
import FeedSkeleton from '../components/feed/FeedSkeleton';

// ── 상수 ─────────────────────────────────────────────────────────────────────

const SCREEN_W    = Dimensions.get('window').width;
const GRID_GAP    = 8;
const GRID_PAD    = 16;
const GRID_CARD_W = Math.floor((SCREEN_W - GRID_PAD * 2 - GRID_GAP) / 2);

const MUSCLE_FILTERS = ['전체', '가슴', '등', '하체', '어깨', '팔'] as const;
type MuscleFilter = (typeof MUSCLE_FILTERS)[number];

// ── 최신순 정렬 ───────────────────────────────────────────────────────────────

function sortByLatest(posts: WorkoutFeedPost[]): WorkoutFeedPost[] {
  return [...posts].sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

// ── 탭 정의 ──────────────────────────────────────────────────────────────────

type FeedTab = '내 헬스장' | '주변 5km' | '전국';

/**
 * 2026-11-04: '전국' 탭 조회 기간. null = 기간 제한 없음.
 * 아직 게시글이 적어서 '24시간 후 사라지는' 기능을 잠시 멈췄다. 다시 켜려면 24로 바꾼다.
 */
const FEED_HOURS_WINDOW: number | null = null;
const TABS: FeedTab[] = ['내 헬스장', '주변 5km', '전국'];

// ── Sub-components ────────────────────────────────────────────────────────────

function TabSegment({
  tabs, active, onPress,
}: {
  tabs: FeedTab[]; active: FeedTab; onPress: (t: FeedTab) => void;
}) {
  return (
    <View style={s.tabRow}>
      {tabs.map(t => (
        <TouchableOpacity
          key={t}
          style={[s.tabBtn, active === t && s.tabBtnActive]}
          onPress={() => onPress(t)}
          activeOpacity={0.75}
        >
          <Text style={[s.tabLabel, active === t && s.tabLabelActive]}>{t}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function EmptyState({ tab, isFallback, message, actionLabel, onAction }: {
  tab: FeedTab; isFallback?: boolean; message?: string;
  actionLabel?: string; onAction?: () => void;
}) {
  const msg =
    message             ? message :
    tab === '내 헬스장' ? '최근 방문한 헬스장의 오운완이 없어요' :
    tab === '주변 5km'  ? '주변 5km 내 오운완이 없어요' :
    isFallback          ? '최근 등록된 오운완이 없어요' :
                          '오늘 등록된 오운완이 없어요';
  return (
    <View style={s.empty}>
      <Ionicons name="image-outline" size={44} color={C.textDim} />
      <Text style={s.emptyText}>{msg}</Text>
      {actionLabel && onAction && (
        <TouchableOpacity onPress={onAction} hitSlop={8} activeOpacity={0.7} style={{ marginTop: 12 }}>
          <Text style={{ fontSize: 13, color: C.accent }}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ── 그리드 카드 ───────────────────────────────────────────────────────────────

function FeedGridCard({
  post,
  width,
  onPress,
}: {
  post:    WorkoutFeedPost;
  width:   number;
  onPress: () => void;
}) {
  const CARD_H = Math.round(width * 4 / 3);
  const sources = getOunwanImageSources(
    { original: post.compositeUri ?? post.photoUri, thumbnail: post.thumbnailUri },
    'grid',
  );

  return (
    <TouchableOpacity
      style={{ width, backgroundColor: C.surface }}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <FallbackImage
        sources={sources}
        style={{ width, height: CARD_H }}
        contentFit="cover"
        cachePolicy="memory-disk"
        placeholder={post.blurhash ? { blurhash: post.blurhash } : undefined}
        transition={200}
      />
      {post.isMyPost && (
        <View style={{
          position: 'absolute', top: 8, left: 8,
          backgroundColor: '#000000', borderRadius: 6,
          paddingHorizontal: 7, paddingVertical: 2,
        }}>
          <Text style={{ fontSize: 9, fontWeight: '800', color: C.accent }}>내 오운완</Text>
        </View>
      )}
      <View style={{
        position: 'absolute', top: 8, right: 8,
        backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: R.pill,
        paddingHorizontal: 6, paddingVertical: 2,
      }}>
        <Text style={{ fontSize: 9, color: '#CCCCCC', fontWeight: '500' }}>
          {(() => {
            const diffMs  = Date.now() - new Date(post.createdAt).getTime();
            const diffH   = Math.floor(diffMs / (1000 * 60 * 60));
            const diffMin = Math.floor(diffMs / (1000 * 60));
            if (diffMin < 1)  return '방금 전';
            // 2026-11-04: 24시간 후 사라지는 기능을 잠시 멈춰서 남은 시간 대신 올린 지 얼마나 됐는지 표시
            if (diffH < 1)    return `${diffMin}분 전`;
            if (diffH < 24)   return `${diffH}시간 전`;
            const diffDays = Math.floor(diffH / 24);
            return `${diffDays}일 전`;
          })()}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function WorkoutFeedScreen() {
  const nav      = useNavigation<any>();
  const { user } = useAuth();
  const [activeTab,    setActiveTab]    = useState<FeedTab>('전국');
  const [posts,        setPosts]        = useState<WorkoutFeedPost[]>([]);
  const [muscleFilter, setMuscleFilter] = useState<MuscleFilter>('전체');
  const [isFeedFallback, setIsFeedFallback] = useState(false);
  const [detailPost,       setDetailPost]       = useState<WorkoutFeedPost | null>(null);
  const [gymDetailId,      setGymDetailId]      = useState<string | null>(null);
  const [machineDetailItem, setMachineDetailItem] = useState<any>(null);

  // 2026-10-19 (F2-2): '내 헬스장' 탭은 홈짐(수동 지정 → 30일 최빈) 오운완을
  // 기간 제한 없이 보여준다. 탭이 활성화될 때 훅이 직접 불러오고, 화면에 다시
  // 포커스될 때(새 업로드 반영)만 아래 useFocusEffect에서 reload한다.
  // activeTab/reload는 ref로 읽어서, 탭을 바꿀 때마다 focus 콜백이 다시 돌며
  // 훅의 로딩과 중복 호출되지 않게 한다.
  const homeFeed = useHomeGymFeed(user?.id, activeTab === '내 헬스장');
  // 2026-10-19 (F2-4): '주변 5km' 탭 — 현재 위치 기준 5km 안 헬스장의 오운완(기간 제한 없음)
  const nearby   = useNearbyFeed(activeTab === '주변 5km', user?.id);
  const nearbyReloadRef = useRef(nearby.reload);
  nearbyReloadRef.current = nearby.reload;
  const [homeGymPickerVisible, setHomeGymPickerVisible] = useState(false);
  const activeTabRef      = useRef(activeTab);
  const homeFeedReloadRef = useRef(homeFeed.reload);
  activeTabRef.current      = activeTab;
  homeFeedReloadRef.current = homeFeed.reload;
  const isFirstFocusRef = useRef(true);
  // 2026-12-02: 당겨서 새로고침 — 오늘 피드(loadPosts)를 다시 불러오고, 보고 있는 탭이
  // '내 헬스장'/'주변 5km'면 그 탭의 피드도 다시 불러온다
  const { refreshing, refreshKey, onRefresh: startRefresh, endRefresh } = usePullToRefresh();
  const onRefresh = useCallback(() => {
    startRefresh();
    if (activeTabRef.current === '내 헬스장') homeFeedReloadRef.current();
    if (activeTabRef.current === '주변 5km') nearbyReloadRef.current();
  }, [startRefresh]);
  useFocusEffect(
    useCallback(() => {
      // 첫 포커스(마운트)는 훅의 enabled 로딩이 담당
      if (isFirstFocusRef.current) { isFirstFocusRef.current = false; return; }
      if (activeTabRef.current === '내 헬스장') homeFeedReloadRef.current();
      if (activeTabRef.current === '주변 5km') nearbyReloadRef.current();
    }, [])
  );

  // 2026-10-13: 기존에는 이 화면이 "오늘의 타겟 부위 자동 필터"를 위한
  // loadFilter effect와, 피드 게시물을 불러오는 loadPosts(useFocusEffect)가
  // 각각 독립적으로 fetchWorkoutLogs(user.id)를 호출하고 있었음 — 같은
  // 사용자의 운동기록을 화면 하나에서 두 번 요청하는 중복 호출. 아래
  // useFocusEffect의 loadPosts 안에서 이미 가져오는 mySessions를 재사용해
  // 타겟 부위 계산까지 함께 처리하도록 통합하고, 이 effect는 제거함.

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadPosts() {
        if (active) setIsFeedFallback(false);
        if (!user?.id) {
          // 2026-11-04: 24시간 제한을 잠시 멈추고 전체 공개 오운완을 보여준다 (FEED_HOURS_WINDOW)
          const serverPosts = await fetchActiveFeedPosts(FEED_HOURS_WINDOW).catch(() => [] as WorkoutFeedPost[]);
          const previewPosts = serverPosts.slice(0, 4);
          if (active) setPosts(previewPosts);
          return;
        }
        const myUserId = user.id;

        // 운동기록 / 최근 헬스장 ID / 피드 게시물 / 분할 루틴 설정 조회는 서로
        // 결과를 필요로 하지 않는 독립적인 조회이므로 동시에 시작한다
        // (순서대로 기다리던 것을 병렬화). fetchSplitConfig는 기존에 별도의
        // loadFilter effect에서 fetchWorkoutLogs와 함께 다시 호출되던 것을
        // 여기로 합쳐, 같은 화면에서 운동기록을 두 번 요청하지 않도록 함.
        const [mySessions, fetchedGymId, initialServerPosts, splitConfig]: [WorkoutLog[], string | null, WorkoutFeedPost[], Awaited<ReturnType<typeof fetchSplitConfig>> | null] = await Promise.all([
          fetchWorkoutLogs(user.id).catch(() => [] as WorkoutLog[]),
          fetchMyLatestGymId(user.id),
          fetchActiveFeedPosts(FEED_HOURS_WINDOW).catch(() => [] as WorkoutFeedPost[]),
          fetchSplitConfig(user.id).catch(() => null),
        ]);

        // 오늘의 타겟 부위 자동 필터 (기존 loadFilter effect 로직을 이식 —
        // mySessions를 그대로 재사용하므로 추가 네트워크 호출 없음)
        const todayStr  = new Date().toDateString();
        const todayLogs = mySessions.filter(
          s => new Date(s.date).toDateString() === todayStr
        );

        let targetKo: string | null = null;
        if (todayLogs.length > 0) {
          // 오늘 일지 있음 → 일지 타겟 부위(영어)를 한글로 변환
          const { toKoMuscle } = await import('../lib/splitUtils');
          const todayMuscleEn  = todayLogs[0].targetMuscles?.[0] ?? null;
          targetKo = todayMuscleEn ? toKoMuscle(todayMuscleEn) : null;
        } else if (splitConfig) {
          // 오늘 일지 없음 → 현재 인덱스 타겟 부위
          targetKo = getTodayTarget(splitConfig.splitType, splitConfig.workoutSplit, splitConfig.splitCurrentIndex);
        }

        if (
          active &&
          targetKo &&
          targetKo !== '휴식' &&
          (MUSCLE_FILTERS as readonly string[]).includes(targetKo)
        ) {
          setMuscleFilter(targetKo as MuscleFilter);
        }

        // 24시간 이내 세션만 필터링
        const cutoff = Date.now() - 24 * 60 * 60 * 1000;
        const recentSessions = mySessions.filter(
          s => new Date(s.date).getTime() >= cutoff
        );

        // 가장 최근 운동한 헬스장 ID
        let latestGymId: string | null = fetchedGymId;
        if (!latestGymId && mySessions.length > 0) {
          const sorted = [...mySessions].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          latestGymId = sorted[0].gymId ?? null;
        }

        const serverPosts = initialServerPosts;

        // 내 게시물: serverPosts에서 가져옴 (routineCardUri 포함)
        // serverPosts가 없으면 로컬 세션으로 fallback
        const serverMyPosts = serverPosts
          .filter(p => p.userId === myUserId)
          .map(p => ({ ...p, isMyPost: true }));

        const myPosts = serverMyPosts.length > 0
          ? serverMyPosts
          : recentSessions
              .map(session => convertSessionToFeedPost(
                session,
                user.id,
                publicNickname(user),
                latestGymId ?? 'g01',
              ))
              .filter((p): p is WorkoutFeedPost => p !== null);

        const otherPosts = (serverPosts.length === 0
          ? filterActivePosts(MOCK_FEED_POSTS)
          : serverPosts
        ).filter(p => p.userId !== myUserId);

        const combined = [...myPosts, ...otherPosts];
        const unique   = combined.filter((p, i, arr) =>
          arr.findIndex(x => x.id === p.id) === i
        );
        if (active) setPosts(sortByLatest(unique));
      }

      perfStart('WorkoutFeedScreen:loadPosts');
      loadPosts().finally(() => { perfEnd('WorkoutFeedScreen:loadPosts'); endRefresh(); });
      return () => { active = false; };
    }, [user, refreshKey])
  );

  const filtered = useMemo(() => {
    // 탭 필터
    let base: WorkoutFeedPost[];
    if (activeTab === '내 헬스장') {
      // 홈짐 오운완 (서버에서 이미 최신순)
      base = homeFeed.posts;
    } else if (activeTab === '주변 5km') {
      // 5km 안 헬스장 오운완 (서버에서 이미 최신순)
      base = nearby.posts;
    } else {
      base = sortByLatest(posts);
    }

    // 부위 필터 (muscleFilter는 한글, p.muscles는 영어이므로 변환 후 비교)
    if (muscleFilter === '전체') return base;
    const targetEn = toEnMuscle(muscleFilter);
    return base.filter(p => p.muscles.some(m => m === targetEn));
  }, [posts, homeFeed.posts, nearby.posts, activeTab, muscleFilter]);

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      <View style={s.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={s.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={s.title}>{isFeedFallback ? '최근 오운완' : '오늘의 오운완'}</Text>
        <View style={{ width: 38 }} />
      </View>

      <TabSegment tabs={TABS} active={activeTab} onPress={setActiveTab} />

      {/* 타겟부위 필터칩 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
        style={{ marginBottom: 8, flexGrow: 0, height: 44 }}
      >
        {MUSCLE_FILTERS.map(filter => (
          <TouchableOpacity hitSlop={{ top: 4, bottom: 4 }}
            key={filter}
            style={[
              s.filterChip,
              muscleFilter === filter && s.filterChipActive,
            ]}
            onPress={() => setMuscleFilter(filter)}
            activeOpacity={0.8}
          >
            <Text style={[
              s.filterChipText,
              muscleFilter === filter && s.filterChipTextActive,
            ]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {activeTab === '내 헬스장' && homeFeed.homeGym && (
        <HomeGymRow
          gymName={homeFeed.homeGym.gymName}
          onPressChange={user?.id ? () => setHomeGymPickerVisible(true) : undefined}
        />
      )}

      {/* 2026-12-15: 불러오는 동안 빈 화면 대신 카드 자리표시 */}
      {activeTab === '내 헬스장' && homeFeed.loading ? <FeedSkeleton cardW={GRID_CARD_W} gap={GRID_GAP} pad={GRID_PAD} />
        : activeTab === '주변 5km' && (nearby.permission === 'checking' || (nearby.permission === 'granted' && nearby.loading)) ? <FeedSkeleton cardW={GRID_CARD_W} gap={GRID_GAP} pad={GRID_PAD} />
        : activeTab === '주변 5km' && nearby.permission === 'denied' ? (
        <LocationPermissionPrompt onPress={nearby.requestPermission} />
      ) : filtered.length === 0 ? (
        <EmptyState
          tab={activeTab}
          isFallback={isFeedFallback}
          message={
            activeTab === '주변 5km' ? '주변 5km 안에 올라온 오운완이 없어요' :
            activeTab !== '내 헬스장' ? undefined :
            homeFeed.homeGym ? `아직 ${homeFeed.homeGym.gymName}의 오운완이 없어요` :
            '운동일지를 기록하면 우리 헬스장 오운완이 보여요'
          }
          actionLabel={activeTab === '내 헬스장' && !homeFeed.homeGym && user?.id ? '헬스장 직접 선택' : undefined}
          onAction={() => setHomeGymPickerVisible(true)}
        />
      ) : (
        <FlatList
          data={filtered}
          onEndReached={
            activeTab === '내 헬스장' ? homeFeed.loadMore :
            activeTab === '주변 5km'  ? nearby.loadMore :
            undefined
          }
          onEndReachedThreshold={0.5}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.textSub} colors={[C.accent]} progressBackgroundColor={C.surface} />}
          keyExtractor={item => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: GRID_GAP, paddingHorizontal: GRID_PAD }}
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 32, gap: GRID_GAP }}
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={5}
          removeClippedSubviews={true}
          renderItem={({ item }) => (
            <FeedGridCard
              post={item}
              width={GRID_CARD_W}
              onPress={() => setDetailPost(item)}
            />
          )}
          ListFooterComponent={() => (
            <>
              {!user?.id && posts.length > 0 && (
                <TouchableOpacity
                  style={s.loginPromptBanner}
                  onPress={() => nav.navigate('Main', { screen: 'Profile' })}
                  activeOpacity={0.85}
                >
                  <View style={s.loginPromptInner}>
                    <Ionicons name="lock-closed-outline" size={20} color={C.accent} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.loginPromptTitle}>더 많은 오운완을 보려면 로그인하세요</Text>
                      <Text style={s.loginPromptSub}>로그인하면 내 헬스장, 주변 운동 친구들의 오운완을 볼 수 있어요</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={C.accent} />
                  </View>
                </TouchableOpacity>
              )}
              <View style={{ height: 40 }} />
            </>
          )}
        />
      )}

      {/* 상세 모달 */}
      {detailPost && (
        <FeedDetailModal
          post={detailPost}
          onClose={() => setDetailPost(null)}
          onPressGym={(gymId) => {
            setDetailPost(null);
            setTimeout(() => setGymDetailId(gymId), 350);
          }}
          onPressMachine={(machineId) => {
            const machine = MACHINES.find(m => m.id === machineId);
            if (machine) {
              setDetailPost(null);
              setTimeout(() => setMachineDetailItem(machine), 350);
            }
          }}
          onVisibilityChanged={(postId, visibility) => {
            // 2026-11-09: 나만 보기로 바꾸면 모든 탭 목록에서 바로 뺀다 (그 외에는 다음 조회 때 반영)
            invalidateActiveFeedPostsCache();
            if (visibility !== 'private') {
              setPosts(prev => prev.map(p => (p.id === postId ? { ...p, visibility } : p)));
              return;
            }
            setPosts(prev => prev.filter(p => p.id !== postId));
            homeFeed.removePost(postId);
            nearby.removePost(postId);
            invalidateActiveFeedPostsCache();
          }}
          onAuthorBlocked={(userId) => {
            // 2026-11-04: 작성자를 차단하면 모든 탭 목록에서 그 사람 글을 바로 뺀다 (다음 조회부터는 DB에서 제외됨)
            setPosts(prev => prev.filter(p => p.userId !== userId));
            homeFeed.posts.filter(p => p.userId === userId).forEach(p => homeFeed.removePost(p.id));
            nearby.posts.filter(p => p.userId === userId).forEach(p => nearby.removePost(p.id));
            invalidateActiveFeedPostsCache();
          }}
        />
      )}

      {/* 내 헬스장 직접 선택 (F2-3, 로그인 유저만) */}
      {user?.id && (
        <HomeGymPickerModal
          visible={homeGymPickerVisible}
          currentGymId={homeFeed.homeGym?.gymId ?? null}
          isManual={homeFeed.homeGym?.source === 'manual'}
          onClose={() => setHomeGymPickerVisible(false)}
          onSelect={async (gymId) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            try {
              await setManualHomeGym(user.id, gymId);
              setHomeGymPickerVisible(false);
              homeFeed.reload();
            } catch {
              Alert.alert('오류', '내 헬스장 변경에 실패했어요.');
            }
          }}
        />
      )}

      <GymDetailModal
        visible={!!gymDetailId}
        gymId={gymDetailId}
        onClose={() => setGymDetailId(null)}
      />

      <MachineDetailModal
        visible={!!machineDetailItem}
        machine={machineDetailItem}
        onClose={() => setMachineDetailItem(null)}
        onSelectGym={(gymId) => {
          setMachineDetailItem(null);
          setTimeout(() => setGymDetailId(gymId), 350);
        }}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingVertical: 12,
  },
  backBtn: {
    width: 38, height: 38, alignItems: 'center', justifyContent: 'center',
    borderRadius: R.inner, backgroundColor: C.surface,
  },
  title: { fontSize: 18, fontWeight: '800', color: C.text },
  tabRow: {
    flexDirection: 'row', marginHorizontal: 16, marginBottom: 8,
    backgroundColor: C.surface, borderRadius: R.inner, padding: 3,
  },
  tabBtn: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 8, borderRadius: R.inner - 2,
  },
  tabBtnActive:   { backgroundColor: C.bg },
  tabLabel:       { fontSize: 13, fontWeight: '600', color: C.textSub },
  tabLabelActive: { color: C.text, fontWeight: '800' },
  empty: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    gap: 12, paddingBottom: 60,
  },
  emptyText: { fontSize: 14, color: C.textSub, fontWeight: '500' },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical:   0,
    height:            36,
    justifyContent:    'center',
    alignItems:        'center',
    borderRadius:      R.pill,
    backgroundColor:   C.surface,
    borderWidth:       1,
    borderColor:       C.border,
  },
  filterChipActive:     { backgroundColor: C.accent, borderColor: C.accent },
  filterChipText:       { fontSize: 13, fontWeight: '600', color: C.textSub },
  filterChipTextActive: { color: C.bg },

  loginPromptBanner: {
    marginHorizontal: 16,
    marginBottom:     16,
    borderRadius:     R.card,
    backgroundColor:  C.accentBg,
    borderWidth:      1,
    borderColor:      C.accent + '40',
    overflow:         'hidden',
  },
  loginPromptInner: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            12,
    padding:        16,
  },
  loginPromptTitle: {
    fontSize:     14,
    fontWeight:   '700',
    color:        C.text,
    marginBottom: 4,
  },
  loginPromptSub: {
    fontSize:   12,
    color:      C.textSub,
    lineHeight: 17,
  },
});
