import React, { useState, useEffect } from 'react';
import { Camera, MapPin, Sparkles, Upload, User, Heart, Search, Compass, LogIn, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from './AuthContext';
import { auth, googleProvider } from './lib/firebase';
import { signInWithPopup } from 'firebase/auth';
import { cn } from './lib/utils';
import { ai, MODELS } from './lib/gemini';
import { Type } from '@google/genai';

// --- Data ---

const REGION_DATA: Record<string, string[]> = {
  '서울특별시': ['강남구', '강동구', '강북구', '강서구', '관악구', '광진구', '구로구', '금천구', '노원구', '도봉구', '동대문구', '동작구', '마포구', '서대문구', '서초구', '성동구', '성북구', '송파구', '양천구', '영등포구', '용산구', '은평구', '종로구', '중구', '중랑구', '성수동', '을지로', '한남동', '홍대', '연남동', '압구정', '가로수길'],
  '부산광역시': ['강서구', '금정구', '기장군', '남구', '동구', '동래구', '부산진구', '북구', '사상구', '사하구', '서구', '수영구', '연제구', '영도구', '중구', '해운대구'],
  '대구광역시': ['남구', '달서구', '달성군', '동구', '북구', '서구', '수성구', '중구', '군위군'],
  '인천광역시': ['계양구', '미추홀구', '남동구', '동구', '부평구', '서구', '연수구', '중구', '강화군', '옹진군'],
  '광주광역시': ['광산구', '남구', '동구', '북구', '서구'],
  '대전광역시': ['대덕구', '동구', '서구', '유성구', '중구'],
  '울산광역시': ['남구', '동구', '북구', '중구', '울주군'],
  '세종특별자치시': ['세종특별자치시'],
  '경기도': ['수원시', '고양시', '용인시', '성남시', '부천시', '화성시', '안산시', '남양주시', '안양시', '평택시', '시흥시', '파주시', '의정부시', '김포시', '광명시', '군포시', '하남시', '오산시', '양주시', '이천시', '구리시', '안성시', '포천시', '의왕시', '양평군', '여주시', '동두천시', '가평군', '과천시', '연천군'],
  '강원도': ['춘천시', '원주시', '강릉시', '동해시', '태백시', '속초시', '삼척시', '홍천군', '횡성군', '영월군', '평창군', '정선군', '철원군', '화천군', '양구군', '인제군', '고성군', '양양군'],
  '충청북도': ['청주시', '충주시', '제천시', '보은군', '옥천군', '영동군', '증평군', '진천군', '괴산군', '음성군', '단양군'],
  '충청남도': ['천안시', '공주시', '보령시', '아산시', '서산시', '논산시', '계룡시', '당진시', '금산군', '부여군', '서천군', '청양군', '홍성군', '예산군', '태안군'],
  '전라북도': ['전주시', '군산시', '익산시', '정읍시', '남원시', '김제시', '완주군', '진안군', '무주군', '장수군', '임실군', '순창군', '고창군', '부안군'],
  '전라남도': ['목포시', '여수시', '순천시', '나주시', '광양시', '담양군', '곡성군', '구례군', '고흥군', '보성군', '화순군', '장흥군', '강진군', '해남군', '영암군', '무안군', '함평군', '영광군', '장성군', '완도군', '진도군', '신안군'],
  '경상북도': ['포항시', '경주시', '김천시', '안동시', '구미시', '영주시', '영천시', '상주시', '문경시', '경산시', '의성군', '청송군', '영양군', '영덕군', '청도군', '고령군', '성주군', '칠곡군', '예천군', '봉화군', '울진군', '울릉군'],
  '경상남도': ['창원시', '진주시', '통영시', '사천시', '김해시', '밀양시', '거제시', '양산시', '의령군', '함안군', '창녕군', '고성군', '남해군', '하동군', '산청군', '함양군', '거창군', '합천군'],
  '제주특별자치도': ['제주시', '서귀포시'],
  '울릉군/독도': ['울릉읍', '독도']
};

const ALL_SPOTS = [
  { id: 1, name: 'CONCRETE HOUSE', area: '성수동', location: '서울 성동구 연무장길 33', style: '브루탈리즘', type: 'portrait', image: 'https://images.unsplash.com/photo-1542385151-efd9000785a0?q=80&w=600' },
  { id: 2, name: 'VINTAGE RECORDS', area: '을지로', location: '서울 중구 을지로 12길', style: '레트로', type: 'portrait', image: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=600' },
  { id: 3, name: 'MINIMAL TERRACE', area: '한남동', location: '서울 용산구 한남동 683-142', style: '미니멀', type: 'portrait', image: 'https://images.unsplash.com/photo-1550586678-f7225f03c44b?q=80&w=600' },
  { id: 4, name: 'STREET ART WALL', area: '홍대', location: '서울 마포구 와우산로 107', style: '스트릿', type: 'portrait', image: 'https://images.unsplash.com/photo-1561571994-3c61c554181a?q=80&w=600' },
  { id: 5, name: 'NAMSAN VIEW', area: '한남동', location: '남산타워', style: '시티뷰', type: 'landscape', image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?q=80&w=600' },
  { id: 6, name: 'HAN-RIVER SUNSET', area: '한남동', location: '반포한강공원', style: '노을', type: 'landscape', image: 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?q=80&w=600' },
  { id: 7, name: 'EULJIRO NIGHT', area: '을지로', location: '을지로3가역', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1578130860888-468f3ca05bf8?q=80&w=600' },
  { id: 8, name: 'GANGNAM NEON', area: '강남', location: '강남역 11번 출구', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1534410145456-7exad35-7c858bd15ed4?q=80&w=600' },
  { id: 9, name: 'IKSEON ALLEY', area: '종로구', location: '익선동 한옥거리', style: '레트로', type: 'portrait', image: 'https://images.unsplash.com/photo-1590487988256-9ed24133863e?q=80&w=600' },
  { id: 10, name: 'FOREST CAFE', area: '연남동', location: '연남동 228-2', style: '미니멀', type: 'portrait', image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=600' },
  { id: 11, name: 'BLUE ROOF', area: '송파구', location: '롯데월드몰', style: '미니멀', type: 'portrait', image: 'https://images.unsplash.com/photo-1518005020251-58321ed0f6ba?q=80&w=600' },
  { id: 12, name: 'TECHNO TUNNEL', area: '강남구', location: '코엑스 별마당도서관', style: '브루탈리즘', type: 'portrait', image: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?q=80&w=600' },
  { id: 13, name: 'SOYANG RIVER', area: '춘천시', location: '소양강 스카이워크', style: '미니멀', type: 'landscape', image: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=600' },
  { id: 14, name: 'GONGJI STREAM', area: '춘천시', location: '춘천 공지천 유원지', style: '스트릿', type: 'portrait', image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=600' },
  { id: 15, name: 'DOSAN PARK', area: '강남구', location: '도산공원', style: '미니멀', type: 'portrait', image: 'https://images.unsplash.com/photo-1493246507139-91e8bef99c02?q=80&w=600' },
  { id: 16, name: 'APGUJEONG ROOD', area: '강남구', location: '압구정 로데오거리', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1582650625119-3a31f8fa2699?q=80&w=600' },
  { id: 17, name: 'YEONNAM CENTRAL', area: '연남동', location: '경의선 숲길', style: '스트릿', type: 'portrait', image: 'https://images.unsplash.com/photo-1517511620798-cec17d428bc0?q=80&w=600' },
  { id: 18, name: 'SEONGSU INDUSTRIAL', area: '성수동', location: '대림창고', style: '브루탈리즘', type: 'landscape', image: 'https://images.unsplash.com/photo-1510936111840-65e151ad71bb?q=80&w=600' },
  { id: 19, name: 'SEONGSU D-TOWER', area: '성수동', location: '서울 성동구 왕십리로 83-21', style: '미니멀', type: 'landscape', image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=600' },
  { id: 20, name: 'HANNAM PIEROT', area: '한남동', location: '서울 용산구 한남대로27길', style: '어반', type: 'portrait', image: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?q=80&w=600' },
  { id: 21, name: 'EULJIRO ARCADE', area: '을지로', location: '세운상가', style: '레트로', type: 'portrait', image: 'https://images.unsplash.com/photo-1555529771-122e5d9f2341?q=80&w=600' },
  { id: 22, name: 'HONGDAE PLAYGROUND', area: '홍대', location: '홍대 걷고싶은거리', style: '스트릿', type: 'portrait', image: 'https://images.unsplash.com/photo-1520110120385-c285d2718305?q=80&w=600' },
  { id: 23, name: 'YEONNAM ALLEY', area: '연남동', location: '연남동 벚꽃길', style: '미니멀', type: 'portrait', image: 'https://images.unsplash.com/photo-1528164344705-47542687990d?q=80&w=600' },
  { id: 24, name: 'GANGNAM SQUARE', area: '강남', location: '강남역 엠스테이지', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1540959733332-e9ab2230a84d?q=80&w=600' },
  { id: 25, name: 'JAMSIL LAKE', area: '송파구', location: '석촌호수', style: '미니멀', type: 'landscape', image: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=600' },
  { id: 26, name: 'COEX LIBRARY', area: '강남구', location: '별마당 도서관', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=80&w=600' },
  { id: 27, name: 'IKSEON CAFE', area: '종로구', location: '종로구 수표로 28길', style: '레트로', type: 'portrait', image: 'https://images.unsplash.com/photo-1493857671297-6a172776c53e?q=80&w=600' },
  { id: 28, name: 'BUCHON HANOK', area: '종로구', location: '북촌한옥마을', style: '레트로', type: 'portrait', image: 'https://images.unsplash.com/photo-1549448842-83b5443e2f5b?q=80&w=600' },
  { id: 29, name: 'SHINSA BOULEVARD', area: '강남구', location: '가로수길', style: '미니멀', type: 'portrait', image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=600' },
  { id: 30, name: 'CHUNCHEON FOREST', area: '춘천시', location: '제이드가든', style: '미니멀', type: 'landscape', image: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=600' },
  { id: 31, name: 'SOUNDS HANNAM', area: '한남동', location: '서울 용산구 대사관로 35', style: '브루탈리즘', type: 'portrait', image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=600' },
  { id: 32, name: 'EULJIRO POACHA', area: '을지로', location: '을지로 노가리골목', style: '레트로', type: 'landscape', image: 'https://images.unsplash.com/photo-1540959733332-e9ab42fcb3f4?q=80&w=600' },
  { id: 33, name: 'HONGDAE CLUB', area: '홍대', location: '홍대 클럽거리', style: '스트릿', type: 'landscape', image: 'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?q=80&w=600' },
  { id: 34, name: 'SEONGSU BLUEBOTTLE', area: '성수동', location: '아차산로 7', style: '미니멀', type: 'portrait', image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=600' },
  { id: 35, name: 'JAMSIL TOWER', area: '송파구', location: '롯데월드타워', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?q=80&w=600' },
  { id: 36, name: 'SEORIPUL PARK', area: '서초구', location: '서리풀공원', style: '미니멀', type: 'landscape', image: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=600' },
  { id: 37, name: 'BANPO BRIDGE', area: '서초구', location: '반포대교 무지개분수', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?q=80&w=600' },
  { id: 38, name: 'GAROSU-GIL ART', area: '강남구', location: '가로수길 벽화거리', style: '스트릿', type: 'portrait', image: 'https://images.unsplash.com/photo-1496293455970-f8581aae0e3c?q=80&w=600' },
  { id: 39, name: 'GOGEL CAFE', area: '성수동', location: '서울 성동구 상원로', style: '브루탈리즘', type: 'portrait', image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=600' },
  { id: 40, name: 'HONGDAE TUNNEL', area: '홍대', location: '홍대 땡땡거리', style: '스트릿', type: 'portrait', image: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?q=80&w=600' },
  { id: 41, name: 'YEONNAM ROOF', area: '연남동', location: '연남동 383-93', style: '어반', type: 'portrait', image: 'https://images.unsplash.com/photo-1517511620798-cec17d428bc0?q=80&w=600' },
  { id: 42, name: 'EULJIRO PRINT', area: '을지로', location: '인현시장 인근', style: '레트로', type: 'portrait', image: 'https://images.unsplash.com/photo-1555529771-122e5d9f2341?q=80&w=600' },
  { id: 43, name: 'NAMYANGJU CAFE', area: '경기도', location: '남양주 한강뷰 카페', style: '미니멀', type: 'landscape', image: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=600' },
  { id: 44, name: 'YEOUIDO PARK', area: '영등포구', location: '여의도 한강공원', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=600' },
  { id: 45, name: 'MANGWON MARKET', area: '마포구', location: '망원시장 거리', style: '레트로', type: 'portrait', image: 'https://images.unsplash.com/photo-1520110120385-c285d2718305?q=80&w=600' },
  { id: 46, name: 'SEOCHO STUDIO', area: '서초구', location: '서초동 123', style: '미니멀', type: 'portrait', image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=600' },
  { id: 47, name: 'SEONGSU CANAL', area: '성수동', location: '성수낙낙', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1542385151-efd9000785a0?q=80&w=600' },
  { id: 48, name: 'HANNAM VILLAGE', area: '한남동', location: '한남동 UN빌리지 인근', style: '미니멀', type: 'portrait', image: 'https://images.unsplash.com/photo-1550586678-f7225f03c44b?q=80&w=600' },
  { id: 49, name: 'CHUNCHEON LAKE', area: '춘천시', location: '의암호', style: '노을', type: 'landscape', image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=600' },
  { id: 50, name: 'GANGNAM LIGHTS', area: '강남', location: '강남대로 432', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1534410145456-7exad35-7c858bd15ed4?q=80&w=600' },
  { id: 51, name: 'JEJU CAMELIA', area: '제주특별자치도', location: '카멜리아 힐', style: '미니멀', type: 'portrait', image: 'https://images.unsplash.com/photo-1520110120385-c285d2718305?q=80&w=600' },
  { id: 52, name: 'BUSAN MARINE', area: '부산광역시', location: '마린시티', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?q=80&w=600' },
  { id: 53, name: 'GWANGJU ACC', area: '광주광역시', location: '국립아시아문화전당', style: '브루탈리즘', type: 'landscape', image: 'https://images.unsplash.com/photo-1542385151-efd9000785a0?q=80&w=600' },
  { id: 54, name: 'INCHEON AIRPORT', area: '인천광역시', location: '인천공항 제2터미널', style: '미니멀', type: 'landscape', image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=600' },
  { id: 55, name: 'GYEONGJU HANOK', area: '경상북도', location: '황리단길', style: '레트로', type: 'portrait', image: 'https://images.unsplash.com/photo-1590487988256-9ed24133863e?q=80&w=600' },
  { id: 56, name: 'DAEJEON SKYLINE', area: '대전광역시', location: '엑스포 다리', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?q=80&w=600' },
  { id: 57, name: 'ULSAN PARK', area: '울산광역시', location: '태화강 국가정원', style: '미니멀', type: 'landscape', image: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=600' },
  { id: 58, name: 'SUWON FORTRESS', area: '경기도', location: '방화수류정', style: '레트로', type: 'landscape', image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=600' },
  { id: 59, name: 'SEJONG LAKE', area: '세종특별자치시', location: '세종호수공원', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=600' },
  { id: 60, name: 'POHANG SEA', area: '경상북도', location: '스페이스 워크', style: '브루탈리즘', type: 'landscape', image: 'https://images.unsplash.com/photo-1510936111840-65e151ad71bb?q=80&w=600' },
  { id: 61, name: 'JEONJU VILLAGE', area: '전라북도', location: '전주 한옥마을', style: '레트로', type: 'portrait', image: 'https://images.unsplash.com/photo-1549448842-83b5443e2f5b?q=80&w=600' },
  { id: 62, name: 'YEOSU NIGHT', area: '전라남도', location: '돌산대교', style: '어반', type: 'landscape', image: 'https://images.unsplash.com/photo-1534410145456-7exad35-7c858bd15ed4?q=80&w=600' },
];

// --- Components ---

const openNaverMap = (name: string, location?: string, area?: string) => {
  const query = location || `${area} ${name}`;
  const url = `https://map.naver.com/v5/search/${encodeURIComponent(query)}`;
  window.open(url, '_blank');
};

const Navbar = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (t: string) => void }) => {
  const { user } = useAuth();
  
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-brand-white/80 backdrop-blur-2xl border-t border-brand-black/5 px-6 pb-10 pt-4 md:top-0 md:bottom-auto md:border-b md:border-t-0 md:pb-4 md:pt-4">
      <div className="max-w-screen-xl mx-auto flex items-center justify-between">
        <div className="hidden md:flex items-center gap-3 font-bold text-2xl tracking-tight cursor-pointer" onClick={() => setActiveTab('explore')}>
          <div className="w-8 h-8 bg-brand-black rounded-lg flex items-center justify-center">
            <Camera className="w-5 h-5 text-white" strokeWidth={2.5} />
          </div>
          <span className="tracking-tighter">SCENE</span>
        </div>
        
        <div className="flex items-center justify-around w-full md:w-auto md:gap-16">
          {[
            { id: 'explore', icon: Compass, label: '탐색' },
            { id: 'near', icon: MapPin, label: '주변' },
            { id: 'ootd', icon: Sparkles, label: 'AI 분석' },
            { id: 'profile', icon: User, label: '마이' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "flex flex-col items-center gap-1.5 transition-all duration-300 relative py-1",
                activeTab === item.id ? "text-brand-black" : "text-brand-black/25 hover:text-brand-black/40"
              )}
            >
              <item.icon className={cn("w-6 h-6 transition-all", activeTab === item.id ? "stroke-[2.2px]" : "stroke-[1.8px]")} />
              <span className={cn("text-[10px] font-semibold tracking-tight md:hidden", activeTab === item.id ? "opacity-100" : "opacity-60")}>{item.label}</span>
              {activeTab === item.id && (
                <motion.div layoutId="nav-dot" className="absolute -bottom-1 w-1 h-1 bg-brand-black rounded-full" />
              )}
            </button>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-6">
          {!user ? (
            <button 
              onClick={() => signInWithPopup(auth, googleProvider)}
              className="flex items-center gap-2 bg-brand-black text-brand-white px-6 py-2.5 rounded-full text-[11px] font-bold tracking-tight hover:shadow-2xl hover:shadow-brand-black/20 active:scale-95 transition-all"
            >
              <LogIn className="w-4 h-4" strokeWidth={2.5} />
              SIGN IN
            </button>
          ) : (
            <div className="w-10 h-10 rounded-full border-2 border-brand-black/5 p-0.5 overflow-hidden ring-2 ring-brand-black/5 ring-offset-2 ring-offset-brand-ivory cursor-pointer" onClick={() => setActiveTab('profile')}>
              {user.photoURL ? <img src={user.photoURL} alt="profile" className="w-full h-full rounded-full object-cover" /> : <User className="w-full h-full text-brand-black p-2" />}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

const SpotDetail = ({ spot, onClose, isLiked, onToggleLike }: { spot: any, onClose: () => void, isLiked: boolean, onToggleLike: () => void }) => {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-brand-white flex flex-col md:flex-row h-screen overflow-y-auto md:overflow-hidden"
    >
      <div className="relative w-full h-[60vh] md:h-full md:w-1/2 shrink-0 overflow-hidden">
        <motion.img 
          initial={{ scale: 1.2 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
          src={spot.image} 
          className="w-full h-full object-cover" 
          alt={spot.name} 
          referrerPolicy="no-referrer" 
        />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-black/20 via-transparent to-transparent" />
        <button 
          onClick={onClose}
          className="absolute top-8 left-8 bg-brand-white/90 backdrop-blur-3xl text-brand-black p-4 rounded-full shadow-2xl active:scale-90 transition-all hover:bg-brand-white"
        >
          <Compass className="w-6 h-6 rotate-180" strokeWidth={2.5} />
        </button>
      </div>
      
      <div className="flex-1 p-10 md:p-20 space-y-12 md:overflow-y-auto">
        <header className="space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black tracking-[0.5em] text-brand-black/30 uppercase">장소 아카이브</span>
            <div className="flex gap-2">
            <span className="text-[10px] font-bold tracking-widest bg-brand-black text-brand-white px-4 py-1.5 rounded-full uppercase">{spot.type}</span>
            <span className="text-[10px] font-bold tracking-widest border border-brand-black/10 px-4 py-1.5 rounded-full uppercase">{spot.style}</span>
          </div>
        </div>
        <h2 className="text-5xl md:text-6xl font-bold tracking-tight leading-tight">{spot.name}</h2>
        <div className="flex items-center gap-3 text-brand-black/40 font-bold text-[13px] tracking-tight">
          <MapPin className="w-5 h-5 text-brand-black/60" />
          {spot.location || spot.area} • SOUTH KOREA
        </div>
        </header>

        <section className="grid grid-cols-2 gap-6">
          <div className="p-8 bg-brand-ivory rounded-[40px] space-y-2 border border-brand-black/5 hover:border-brand-black/10 transition-colors">
            <p className="text-[10px] font-black tracking-[0.3em] text-brand-black/20 uppercase">최적의 채광</p>
            <p className="font-display font-black text-xl italic tracking-tighter">GOLDEN HOUR</p>
            <p className="text-[10px] font-bold opacity-40 uppercase">권장 시간: 17:30</p>
          </div>
          <div className="p-8 bg-brand-ivory rounded-[40px] space-y-2 border border-brand-black/5 hover:border-brand-black/10 transition-colors">
             <p className="text-[10px] font-black tracking-[0.3em] text-brand-black/20 uppercase">혼잡도</p>
             <p className="font-display font-black text-xl italic tracking-tighter">보통</p>
             <p className="text-[10px] font-bold opacity-40 uppercase">평일 방문 추천</p>
          </div>
        </section>

        <section className="space-y-6">
          <h3 className="text-2xl font-display font-black italic tracking-tighter uppercase">촬영 가이드</h3>
          <div className="grid gap-4">
            {[
              "콘크리트의 거친 텍스처를 배경으로 차가운 도시 분위기를 연출하세요.",
              "로우 앵글을 활용하여 인물의 실루엣과 하늘의 대비를 강조하는 것을 추천합니다.",
              "건축물의 기하학적 선을 프레임 가이드로 활용하면 더욱 안정적인 결과물을 얻을 수 있습니다."
            ].map((tip, i) => (
              <div key={i} className="flex gap-4 p-6 bg-white rounded-3xl border border-brand-black/5">
                <div className="w-8 h-8 rounded-full bg-brand-black text-brand-white flex items-center justify-center text-[10px] font-black shrink-0 italic">{i+1}</div>
                <p className="text-sm text-brand-black/60 font-medium leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="pt-10 flex gap-4">
          <button 
            onClick={() => openNaverMap(spot.name, spot.location, spot.area)}
            className="flex-1 bg-brand-black text-brand-white py-7 rounded-[32px] font-display font-black text-3xl tracking-tighter shadow-2xl active:scale-[0.98] transition-all hover:shadow-brand-black/30 flex items-center justify-center gap-3"
          >
            NAVER MAP <ChevronRight className="w-6 h-6" />
          </button>
          <button 
            onClick={onToggleLike}
            className="w-20 bg-brand-ivory rounded-[32px] flex items-center justify-center border border-brand-black/5 active:scale-[0.98] transition-all"
          >
            <Heart className={cn("w-8 h-8 transition-colors", isLiked ? "fill-red-500 text-red-500" : "text-brand-black/40")} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const NearTab = () => {
    const [status, setStatus] = useState<'idle' | 'searching' | 'granted' | 'denied'>('idle');
    const [permissionPrompt, setPermissionPrompt] = useState(false);

    const requestPermission = () => {
        setStatus('searching');
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                () => {
                    setTimeout(() => setStatus('granted'), 2000);
                },
                () => {
                    setStatus('denied');
                }
            );
        } else {
            setStatus('denied');
        }
    };

    return (
        <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 space-y-12">
            <div className="relative">
                <AnimatePresence mode="wait">
                    {status === 'idle' && (
                        <motion.div 
                            key="idle"
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 1.2, opacity: 0 }}
                            className="w-32 h-32 bg-brand-black flex items-center justify-center rounded-full shadow-2xl cursor-pointer active:scale-95 transition-transform"
                            onClick={requestPermission}
                        >
                            <MapPin className="w-12 h-12 text-brand-white" strokeWidth={1.5} />
                        </motion.div>
                    )}
                    {status === 'searching' && (
                        <motion.div 
                            key="searching"
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 1.2, opacity: 0 }}
                            className="relative w-48 h-48 flex items-center justify-center"
                        >
                            <motion.div 
                                animate={{ scale: [1, 1.5], opacity: [0.3, 0] }}
                                transition={{ repeat: Infinity, duration: 2 }}
                                className="absolute inset-0 border border-brand-black rounded-full"
                            />
                            <motion.div 
                                animate={{ scale: [1, 1.5], opacity: [0.2, 0] }}
                                transition={{ repeat: Infinity, duration: 2, delay: 0.5 }}
                                className="absolute inset-0 border border-brand-black rounded-full"
                            />
                            <div className="w-16 h-16 bg-brand-black rounded-full animate-pulse" />
                        </motion.div>
                    )}
                    {status === 'denied' && (
                        <motion.div 
                           key="denied"
                           initial={{ opacity: 0 }}
                           animate={{ opacity: 1 }}
                           className="flex flex-col items-center gap-6"
                        >
                            <div className="w-24 h-24 bg-red-50 text-red-500 rounded-full flex items-center justify-center">
                                <MapPin className="w-10 h-10" />
                            </div>
                            <div className="text-center space-y-10">
                                <div className="space-y-3">
                                    <h3 className="text-2xl font-display font-black italic tracking-tighter uppercase">권한 거부됨</h3>
                                    <p className="text-sm text-brand-black/40 max-w-xs mx-auto leading-relaxed">
                                        아이폰의 경우 [설정 &gt; 개인정보 보호 및 보안 &gt; 위치 서비스]에서 <span className="font-black text-brand-black">SCENE</span>의 권한을 허용해 주세요.
                                    </p>
                                </div>
                                <button 
                                    onClick={requestPermission}
                                    className="px-10 py-4 bg-brand-black text-brand-white rounded-full font-black text-xs tracking-[0.2em] uppercase active:scale-95 transition-transform relative z-10"
                                >
                                    다시 시도
                                </button>
                            </div>
                        </motion.div>
                    )}
                    {status === 'granted' && (
                        <motion.div 
                            key="granted"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-center space-y-6"
                        >
                           <div className="w-24 h-24 bg-brand-black text-brand-white rounded-full flex items-center justify-center mx-auto shadow-2xl">
                               <Sparkles className="w-12 h-12" />
                           </div>
                           <div className="space-y-2">
                               <h3 className="text-3xl font-display font-black italic tracking-tighter uppercase">장소 발견</h3>
                               <p className="text-sm text-brand-black/40">주변 1km 이내 12개의 스팟을 찾았습니다.</p>
                           </div>
                           <button className="px-12 py-5 bg-brand-black text-brand-white rounded-full font-display font-black text-xl tracking-tighter shadow-2xl active:scale-95 transition-all">
                                지도 보기
                           </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            
            {(status === 'idle' || status === 'searching') && (
                <div className="text-center space-y-3">
                    <h3 className="text-4xl font-display font-black italic tracking-tighter leading-none">당신의 위치는 어디인가요?</h3>
                    <p className="text-brand-black/40 text-[10px] font-black uppercase tracking-[0.3em]">위치 권한을 허용하고 숨겨진 명소를 찾아보세요</p>
                </div>
            )}
        </div>
    );
}

const ExploreTab = ({ likedSpots, toggleLike, userPrefs, initialFilter }: { likedSpots: number[], toggleLike: (id: number) => void, userPrefs: any, initialFilter?: { area?: string; query?: string } }) => {
  const popularAreas = ['성수동', '한남동', '을지로', '홍대', '강남', '연남동', '종로구', '송파구', '춘천시'];
  const [selectedArea, setSelectedArea] = useState(initialFilter?.area || '전체');
  const [photoType, setPhotoType] = useState<'all' | 'portrait' | 'landscape'>('all');
  const [selectedSpot, setSelectedSpot] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState(initialFilter?.query || '');
  const [displayCount, setDisplayCount] = useState(6);

  // Effect to sync with initialFilter if it changes
  useEffect(() => {
    if (initialFilter?.area) {
      setSelectedArea(initialFilter.area);
      setDisplayCount(6); // Reset on area change
    }
    if (initialFilter?.query) setSearchQuery(initialFilter.query);
  }, [initialFilter]);

  // Enhanced mapping for better recommendations
  const districtToArea: Record<string, string[]> = {
    '마포구': ['홍대', '연남동'],
    '성동구': ['성수동'],
    '중구': ['을지로'],
    '용산구': ['한남동'],
    '서초구': ['강남'],
    '강남구': ['강남', '강남구'],
    '종로구': ['종로구'],
    '송파구': ['송파구'],
    '춘천시': ['춘천시']
  };

  const recommendedSpots = ALL_SPOTS.filter(s => {
    if (!userPrefs) return false;
    const areas = districtToArea[userPrefs.district] || [userPrefs.district];
    const matchRegion = s.area === userPrefs.district || areas.includes(s.area);
    const matchStyle = s.style === userPrefs.style;
    return matchRegion || matchStyle;
  }).sort((a, b) => {
    // Priority: both region and style match > only region > only style
    const aRegion = (districtToArea[userPrefs.district] || [userPrefs.district]).includes(a.area);
    const aStyle = a.style === userPrefs.style;
    const bRegion = (districtToArea[userPrefs.district] || [userPrefs.district]).includes(b.area);
    const bStyle = b.style === userPrefs.style;
    
    if (aRegion && aStyle && !(bRegion && bStyle)) return -1;
    if (!(aRegion && aStyle) && bRegion && bStyle) return 1;
    if (aRegion && !bRegion) return -1;
    if (!aRegion && bRegion) return 1;
    return 0;
  }).slice(0, 3);

  const spots = ALL_SPOTS.filter(s => {
    const isExactMatch = s.area === selectedArea || selectedArea === '전체';
    const isRegionMatch = selectedArea in REGION_DATA && (s.area === selectedArea || REGION_DATA[selectedArea].includes(s.area) || (districtToArea[s.area] && districtToArea[s.area].some(a => REGION_DATA[selectedArea].includes(a))));
    
    return (isExactMatch || isRegionMatch) && 
      (photoType === 'all' || s.type === photoType) &&
      (s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.area.includes(searchQuery))
  });

  return (
    <div className="space-y-10 py-6 md:py-10">
      <AnimatePresence>
        {selectedSpot && (
          <SpotDetail 
            spot={selectedSpot} 
            onClose={() => setSelectedSpot(null)} 
            isLiked={likedSpots.includes(selectedSpot.id)}
            onToggleLike={() => toggleLike(selectedSpot.id)}
          />
        )}
      </AnimatePresence>

      <header className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-brand-black/40 text-[10px] font-black tracking-[0.4em] uppercase">
            <div className="w-10 h-[1px] bg-brand-black/20" />
            Perspective
          </div>
          {initialFilter?.area && (
            <div className="flex items-center gap-2 bg-brand-black text-brand-white px-4 py-1.5 rounded-full">
              <Sparkles className="w-3 h-3" />
              <span className="text-[9px] font-black tracking-widest uppercase">Style Matched</span>
            </div>
          )}
        </div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 md:gap-0">
          <div className="space-y-3">
            <h1 className="text-5xl font-bold tracking-tight leading-tight">
              {initialFilter?.area ? (
                <>
                  <span className="text-brand-black/30">{initialFilter.area}</span> <br/>
                  추천 컬렉션
                </>
              ) : (
                <>
                  당신의 시선을 <br/>
                  <span className="relative inline-block pb-1">
                    발견하세요
                    <motion.div 
                      initial={{ width: 0 }}
                      whileInView={{ width: '100%' }}
                      className="absolute bottom-0 left-0 h-1.5 bg-brand-black/10 -z-10 rounded-full"
                    />
                  </span>
                </>
              )}
            </h1>
            <p className="text-brand-black/40 font-semibold max-w-sm text-[13px] leading-relaxed tracking-tight">
              {initialFilter?.area ? `분석된 스타일에 가장 어울리는 ${initialFilter.area}의 명소들입니다.` : "감각적인 사진을 위한 큐레이션."}
            </p>
          </div>
          
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative group flex-1 md:w-80">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-black/20 group-focus-within:text-brand-black transition-colors" />
              <input 
                type="text" 
                placeholder="장소를 검색하세요..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-brand-black/5 border border-transparent focus:border-brand-black/10 focus:bg-white focus:shadow-2xl transition-all rounded-full py-4 pl-12 pr-6 text-sm font-medium tracking-tight outline-none"
              />
            </div>
          </div>
        </div>
      </header>

      {userPrefs && recommendedSpots.length > 0 && selectedArea === '전체' && searchQuery === '' && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
               <h3 className="text-xl font-bold tracking-tight">{userPrefs.district} 추천 스팟</h3>
               <p className="text-[11px] text-brand-black/40 font-bold uppercase tracking-widest">{userPrefs.style} 스타일 기반 큐레이션</p>
            </div>
            <Sparkles className="w-5 h-5 text-brand-black/20" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recommendedSpots.map((spot) => (
              <motion.div 
                key={`rec-${spot.id}`}
                whileHover={{ y: -5 }}
                onClick={() => setSelectedSpot(spot)}
                className="relative h-48 bg-white rounded-[32px] overflow-hidden border border-brand-black/5 cursor-pointer shadow-xl shadow-brand-black/5"
              >
                <img src={spot.image} alt={spot.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-black/80 via-transparent to-transparent" />
                <div className="absolute inset-0 p-6 flex flex-col justify-end text-brand-white">
                  <p className="text-[8px] font-black tracking-widest opacity-60 uppercase">{spot.area}</p>
                  <h4 className="font-bold text-lg leading-tight">{spot.name}</h4>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      <div className="space-y-8">
        <div className="flex items-center justify-between border-b border-brand-black/10 pb-4">
          <div className="flex gap-8">
            {[
              { id: 'all', label: '전체' },
              { id: 'portrait', label: '인물' },
              { id: 'landscape', label: '풍경' }
            ].map((type) => (
              <button
                key={type.id}
                onClick={() => setPhotoType(type.id as any)}
                className={cn(
                  "text-[11px] font-black tracking-[0.2em] transition-all relative pb-4",
                  photoType === type.id 
                    ? "text-brand-black" 
                    : "text-brand-black/20 hover:text-brand-black/40"
                )}
              >
                {type.label.toUpperCase()}
                {photoType === type.id && (
                  <motion.div layoutId="underline" className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-black" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-4 -mx-4 px-4 no-scrollbar">
          {['전체', ...popularAreas].map((area) => (
            <button
              key={area}
              onClick={() => setSelectedArea(area)}
              className={cn(
                "whitespace-nowrap px-8 py-3 rounded-2xl text-[12px] font-black transition-all duration-500",
                selectedArea === area 
                  ? "bg-brand-black text-brand-white shadow-xl scale-95" 
                  : "bg-white/50 backdrop-blur-sm text-brand-black/30 border border-brand-black/5 hover:border-brand-black/20 hover:text-brand-black"
              )}
            >
              {area === '전체' ? '전체 지역' : area.toUpperCase()}
            </button>
          ))}
          {selectedArea !== '전체' && !popularAreas.includes(selectedArea) && (
            <button
              key="custom-area"
              onClick={() => setSelectedArea(selectedArea)}
              className="whitespace-nowrap px-8 py-3 rounded-2xl text-[12px] font-black bg-brand-black text-brand-white shadow-xl scale-95 transition-all duration-500"
            >
              {selectedArea.toUpperCase()}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {spots.slice(0, displayCount).map((spot, idx) => (
            <motion.div
              layout
              key={spot.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              onClick={() => setSelectedSpot(spot)}
              className="group cursor-pointer"
            >
              <div className="relative aspect-[3/4.5] rounded-[32px] overflow-hidden bg-brand-white shadow-2xl shadow-brand-black/5">
                <img 
                  src={spot.image} 
                  className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-110" 
                  alt={spot.name} 
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-black/90 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-100" />
                <div className="absolute inset-0 p-6 flex flex-col justify-end text-brand-white">
                  <div className="space-y-1 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                    <p className="text-[9px] font-black uppercase tracking-[0.3em] opacity-60">{spot.area}</p>
                    <h3 className="font-display font-black text-xl italic leading-none">{spot.name}</h3>
                    <div className="flex items-center justify-between mt-4 opacity-0 group-hover:opacity-100 transition-all duration-500 delay-100">
                       <span className="text-[9px] font-black tracking-widest border border-brand-white/40 px-3 py-1 rounded-full uppercase">{spot.style}</span>
                       <button 
                         onClick={(e) => {
                           e.stopPropagation();
                           toggleLike(spot.id);
                         }}
                         className="hover:scale-125 transition-transform"
                       >
                         <Heart className={cn("w-5 h-5", likedSpots.includes(spot.id) ? "fill-red-500 text-red-500" : "text-brand-white")} />
                       </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {spots.length > displayCount && (
        <div className="flex justify-center pt-8">
          <button 
            onClick={() => setDisplayCount(prev => prev + 6)}
            className="group relative flex items-center gap-4 bg-brand-black text-brand-white px-10 py-5 rounded-full font-black text-[11px] tracking-[0.3em] uppercase overflow-hidden shadow-2xl hover:shadow-brand-black/40 active:scale-95 transition-all"
          >
            <div className="absolute inset-0 bg-brand-ivory opacity-0 group-hover:opacity-10 transition-opacity" />
            LOAD MORE SCENES
            <ChevronRight className="w-4 h-4 rotate-90 transition-transform group-hover:translate-y-1" />
          </button>
        </div>
      )}
    </div>
  );
};


const OOTDTab = ({ onExplore }: { onExplore: (region?: string) => void }) => {
  const [uploading, setUploading] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loadingPhase, setLoadingPhase] = useState(0);

  const loadingMessages = [
    "이미지 스캔 중...",
    "패션 아이템 분석 중...",
    "스타일 무드 추출 중...",
    "최적의 지역 매칭 중...",
    "리포트 생성 중..."
  ];

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    setUploading(true);
    setLoadingPhase(0);
    
    // Simulate phase changes for better UX
    const phaseInterval = setInterval(() => {
      setLoadingPhase(prev => (prev < 4 ? prev + 1 : prev));
    }, 1000);
    
    try {
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(file);
      });

      const response = await ai.models.generateContent({
        model: MODELS.VISION,
        contents: [
          {
            parts: [
              { text: "Analyze the person's outfit in this photo. Provide: 1. items (list of clothing), 2. mood (style name), 3. bestRegion (the best neighborhood in Korea for this style), 4. reason (why this neighborhood), 5. recommendedSpots (list of 3 spots in that neighborhood with 'name' and 'reason'). All text must be in Korean. Output only JSON." },
              { inlineData: { data: base64, mimeType: file.type } }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mood: { type: Type.STRING },
              bestRegion: { type: Type.STRING },
              reason: { type: Type.STRING },
              items: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedSpots: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, reason: { type: Type.STRING } } } }
            },
            required: ["mood", "bestRegion", "reason", "items", "recommendedSpots"]
          }
        }
      });

      if (response.text) {
        setAnalysis(JSON.parse(response.text));
      }
    } catch (err) {
      console.error(err);
    } finally {
      clearInterval(phaseInterval);
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-12 py-6 md:py-10">
      <header className="text-center space-y-3">
        <div className="inline-block px-3 py-1 bg-brand-black text-brand-white text-[9px] font-bold tracking-[0.1em] rounded-full mb-2 uppercase">AI Powered</div>
        <h1 className="text-4xl font-bold tracking-tight leading-tight">스타일 매칭 분석</h1>
        <p className="text-brand-black/50 text-[15px] font-medium leading-relaxed">오늘의 룩과 가장 어울리는 동네를 추천해드립니다.</p>
      </header>

      <div className="relative aspect-[3/4.2] bg-white rounded-[48px] border border-brand-black/5 flex flex-col items-center justify-center p-4 overflow-hidden group shadow-2xl shadow-brand-black/5">
        {!preview ? (
          <div className="flex flex-col items-center p-8 space-y-6">
            <div className="w-20 h-20 bg-brand-ivory rounded-full flex items-center justify-center transition-transform duration-700 group-hover:scale-110 group-hover:rotate-12">
              <Upload className="w-8 h-8 opacity-40" />
            </div>
            <div className="text-center space-y-2">
              <p className="font-bold text-xl tracking-tight">룩을 업로드하세요</p>
              <p className="text-sm text-brand-black/40 px-8">전신 사진을 업로드하면 AI가 실시간으로 스타일과 어울리는 지역을 매칭합니다.</p>
            </div>
            <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleFile} accept="image/*" />
          </div>
        ) : (
          <div className="w-full h-full relative">
            <img src={preview} className="w-full h-full object-cover rounded-[40px]" alt="Preview" />
            <button 
              onClick={() => { setPreview(null); setAnalysis(null); }}
              className="absolute top-6 right-6 bg-brand-black/90 backdrop-blur-xl text-brand-white p-3 rounded-full hover:scale-110 active:scale-95 transition-all shadow-xl"
            >
              <LogIn className="w-5 h-5 rotate-180" />
            </button>
            {uploading && (
              <div className="absolute inset-0 bg-brand-black/80 backdrop-blur-md flex flex-col items-center justify-center text-brand-white p-8">
                <motion.div 
                  animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
                  transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                >
                  <Sparkles className="w-16 h-16 text-brand-white shadow-glow" />
                </motion.div>
                <div className="mt-8 text-center space-y-4">
                   <p className="font-display font-black tracking-[0.2em] text-2xl uppercase">분석 중</p>
                   <div className="space-y-1">
                     <p className="text-[10px] font-bold opacity-100 uppercase tracking-widest text-brand-ivory">
                        {loadingMessages[loadingPhase]}
                     </p>
                     <div className="w-32 h-[2px] bg-white/10 rounded-full mx-auto overflow-hidden">
                        <motion.div 
                          className="h-full bg-brand-white"
                          initial={{ width: 0 }}
                          animate={{ width: `${(loadingPhase + 1) * 20}%` }}
                        />
                     </div>
                   </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {analysis && (
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-10"
          >
            <div className="bg-brand-black text-brand-white p-10 rounded-[48px] space-y-8 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)]">
              <div className="flex items-center justify-between border-b border-brand-white/10 pb-6">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-bold tracking-[0.2em] opacity-40">Style DNA</p>
                  <h3 className="text-2xl font-bold tracking-tight">{analysis.mood}</h3>
                </div>
                <div className="text-right space-y-1">
                  <p className="text-[10px] uppercase font-bold tracking-[0.2em] opacity-40">Best Fit</p>
                  <h3 className="text-2xl font-bold tracking-tight text-brand-ivory">{analysis.bestRegion}</h3>
                </div>
              </div>
              
              <div className="space-y-2">
                <p className="text-[10px] uppercase font-bold tracking-[0.2em] opacity-40">Reasoning</p>
                <p className="text-sm font-medium leading-relaxed opacity-80">{analysis.reason}</p>
              </div>

              <div className="space-y-4">
                 <p className="text-[10px] uppercase font-bold tracking-[0.2em] opacity-40">Analyzed Items</p>
                 <div className="flex flex-wrap gap-2">
                  {analysis.items.map((item: string) => (
                    <span key={item} className="text-[11px] bg-brand-white/10 border border-brand-white/10 px-4 py-2 rounded-full font-bold">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between px-1">
                <h3 className="font-bold text-2xl tracking-tight">추천 장소</h3>
                <span className="text-[10px] font-black tracking-widest text-brand-black/20 uppercase">{analysis.bestRegion} 기반</span>
              </div>
              <div className="grid gap-4">
                {analysis.recommendedSpots.map((spot: any, idx: number) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    key={spot.name} 
                    className="group bg-white p-8 rounded-[32px] border border-brand-black/5 hover:border-brand-black/20 hover:shadow-xl transition-all flex items-center gap-6 cursor-default"
                  >
                    <div className="w-14 h-14 bg-brand-ivory rounded-2xl flex items-center justify-center shrink-0 group-hover:bg-brand-black group-hover:text-brand-white transition-colors duration-500">
                      <MapPin className="w-6 h-6" />
                    </div>
                    <div className="space-y-1 flex-1">
                      <h4 className="font-black text-lg tracking-tight uppercase">{spot.name}</h4>
                      <p className="text-xs text-brand-black/50 leading-relaxed font-medium">{spot.reason}</p>
                    </div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        openNaverMap(spot.name, undefined, analysis.bestRegion);
                      }}
                      className="p-4 bg-brand-ivory rounded-2xl text-brand-black hover:bg-brand-black hover:text-brand-white transition-all active:scale-90"
                    >
                      <Compass className="w-5 h-5" />
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>
            
            <button 
              onClick={() => onExplore(analysis?.bestRegion)}
              className="w-full bg-brand-black text-brand-white py-6 rounded-3xl font-bold text-xl tracking-tight active:scale-[0.98] transition-all shadow-2xl hover:shadow-brand-black/20"
            >
              추천 장소 더보기
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ProfileTab = ({ likedSpots, toggleLike, userScenes, addUserScene }: { likedSpots: number[], toggleLike: (id: number) => void, userScenes: any[], addUserScene: (scene: any) => void }) => {
    const { user, loading } = useAuth();
    const [viewMode, setViewMode] = useState<'profile' | 'saved' | 'mine'>('profile');
    const [selectedSpot, setSelectedSpot] = useState<any>(null);

    const savedSpots = ALL_SPOTS.filter(s => likedSpots.includes(s.id));

    if (loading) return null;

    if (viewMode === 'saved' || viewMode === 'mine') {
        const title = viewMode === 'saved' ? 'Saved Collection' : 'My Scenes Archive';
        const description = viewMode === 'saved' ? 'Archive of your perspective frame by frame.' : 'Your personal visual diary and captured moments.';
        const spots = viewMode === 'saved' ? savedSpots : userScenes;

        return (
            <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-12"
            >
                <input 
                    type="file" 
                    id="scene-upload-input" 
                    className="hidden" 
                    accept="image/*"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                                addUserScene({
                                    id: Date.now(),
                                    name: 'MY SCENE',
                                    area: 'CUSTOM',
                                    style: 'PERSONAL',
                                    type: 'portrait',
                                    image: reader.result as string,
                                    isMine: true
                                });
                            };
                            reader.readAsDataURL(file);
                        }
                    }}
                />
                <AnimatePresence>
                    {selectedSpot && (
                        <SpotDetail 
                            spot={selectedSpot} 
                            onClose={() => setSelectedSpot(null)} 
                            isLiked={likedSpots.includes(selectedSpot.id)}
                            onToggleLike={() => toggleLike(selectedSpot.id)}
                        />
                    )}
                </AnimatePresence>

                <header className="flex items-center justify-between">
                    <button 
                        onClick={() => setViewMode('profile')}
                        className="flex items-center gap-3 text-brand-black/40 text-[10px] font-black tracking-[0.4em] uppercase group"
                    >
                        <Compass className="w-5 h-5 rotate-180 group-hover:-translate-x-1 transition-transform" />
                        BACK TO PROFILE
                    </button>
                </header>

                <div className="space-y-4">
            <h2 className="text-4xl font-bold tracking-tight leading-tight">{viewMode === 'saved' ? '저장한 장소' : '나의 기록'}</h2>
            <p className="text-brand-black/40 font-medium text-[15px] tracking-tight">{viewMode === 'saved' ? '당신이 포착한 순간들의 기록.' : '당신만의 시각적 일기와 소중한 순간들.'}</p>
        </div>

        {spots.length === 0 && viewMode !== 'mine' ? (
            <div className="py-20 text-center space-y-4 text-brand-black/20">
                <div className="w-20 h-20 bg-brand-black/5 rounded-full flex items-center justify-center mx-auto">
                    {viewMode === 'saved' ? <Heart className="w-8 h-8" /> : <Camera className="w-8 h-8" />}
                </div>
                <p className="text-sm font-black uppercase tracking-[0.3em]">아직 기록된 내용이 없습니다</p>
            </div>
        ) : (
                    <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
                        {viewMode === 'mine' && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                onClick={() => document.getElementById('scene-upload-input')?.click()}
                                className="group cursor-pointer relative aspect-[3/4] rounded-[32px] overflow-hidden bg-brand-black/[0.02] border-2 border-dashed border-brand-black/10 flex flex-col items-center justify-center space-y-4 hover:border-brand-black/20 transition-all"
                            >
                                <div className="w-12 h-12 rounded-full bg-brand-black text-brand-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                    <Camera className="w-6 h-6" />
                                </div>
                                <div className="text-center">
                                    <p className="text-[11px] font-black tracking-widest uppercase">ADD SCENE</p>
                                    <p className="text-[9px] font-bold text-brand-black/30">Capture the moment</p>
                                </div>
                            </motion.div>
                        )}
                        {spots.map((spot: any, idx: number) => (
                            <motion.div
                                key={spot.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: (idx + 1) * 0.05 }}
                                onClick={() => setSelectedSpot(spot)}
                                className="group cursor-pointer relative aspect-[3/4] rounded-[32px] overflow-hidden bg-brand-white shadow-2xl shadow-brand-black/5"
                            >
                                <img src={spot.image} className="w-full h-full object-cover" alt={spot.name} referrerPolicy="no-referrer" />
                                <div className="absolute inset-0 bg-gradient-to-t from-brand-black/80 via-transparent to-transparent opacity-60" />
                                <div className="absolute inset-0 p-6 flex flex-col justify-end text-brand-white">
                                    <p className="text-[9px] font-black uppercase tracking-[0.3em] opacity-60">{spot.area || 'PERSONAL ARCHIVE'}</p>
                                    <h3 className="font-display font-black text-xl italic leading-none">{spot.name}</h3>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </motion.div>
        );
    }

    return (
        <div className="max-w-xl mx-auto">
            {!user ? (
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="min-h-[70vh] flex flex-col items-center justify-center p-8 text-center"
                >
                    <div className="relative mb-12">
                        <motion.div 
                            animate={{ rotate: 360 }}
                            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                            className="absolute -inset-12 border border-brand-black/5 rounded-full"
                        />
                        <div className="w-32 h-32 bg-brand-black rounded-full flex items-center justify-center shadow-2xl relative z-10">
                            <User className="w-12 h-12 text-brand-white" strokeWidth={1} />
                        </div>
                    </div>
                    
                    <div className="space-y-4 mb-12 text-center">
                        <h2 className="text-3xl font-bold tracking-tight">시작하기</h2>
                        <p className="text-brand-black/50 text-[15px] max-w-xs mx-auto leading-relaxed">
                            나만의 포토 스팟을 저장하고,<br/>
                            AI가 분석하는 최적의 코디를 제안받으세요.
                        </p>
                    </div>

                    <button 
                        onClick={() => {
                            signInWithPopup(auth, googleProvider).catch(error => {
                                if (error.code !== 'auth/cancelled-popup-request') {
                                    console.error("Login Error:", error);
                                }
                            });
                        }}
                        className="group relative flex items-center justify-center gap-4 bg-brand-black text-brand-white w-full max-w-xs py-5 rounded-3xl font-bold text-lg tracking-tight overflow-hidden active:scale-[0.98] transition-all shadow-2xl hover:shadow-brand-black/30"
                    >
                        <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                        <LogIn className="w-5 h-5 relative z-10" strokeWidth={2.5} />
                        <span className="relative z-10 uppercase">START WITH GOOGLE</span>
                    </button>
                    
                    <p className="mt-8 text-[10px] font-bold text-brand-black/20 tracking-widest uppercase">
                        Your perspective matters
                    </p>
                </motion.div>
            ) : (
                <div className="py-8 space-y-12">
                    <div className="relative flex justify-end gap-3 px-2 z-10">
                        <button 
                            onClick={() => alert('AI Style DNA 분석 기능을 준비 중입니다.')}
                            className="flex items-center gap-2 bg-brand-black text-brand-white px-5 py-2.5 rounded-full shadow-lg active:scale-95 transition-transform"
                        >
                            <Sparkles className="w-4 h-4" />
                            <span className="text-[10px] font-black tracking-widest uppercase">DNA 분석</span>
                        </button>
                        <button 
                            onClick={() => document.getElementById('scene-upload-input')?.click()}
                            className="flex items-center gap-2 bg-white text-brand-black border border-brand-black/5 px-5 py-2.5 rounded-full shadow-lg active:scale-95 transition-transform"
                        >
                            <Upload className="w-4 h-4" />
                            <span className="text-[10px] font-black tracking-widest uppercase">사진 업로드</span>
                        </button>
                        <input 
                            id="scene-upload-input"
                            type="file" 
                            className="hidden" 
                            accept="image/*"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    const url = URL.createObjectURL(file);
                                    addUserScene({
                                        id: Date.now(),
                                        name: 'MY CAPTURE',
                                        area: 'PERSONAL ARCHIVE',
                                        style: 'MY STYLE',
                                        image: url,
                                        type: 'portrait'
                                    });
                                }
                            }}
                        />
                    </div>

                    <header className="flex flex-col items-center text-center space-y-6">
                        <div className="relative">
                            <div className="w-32 h-32 rounded-full border-4 border-white shadow-2xl overflow-hidden ring-4 ring-brand-black/5">
                                {user.photoURL ? (
                                    <img src={user.photoURL} alt="profile" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-brand-black flex items-center justify-center">
                                        <User className="w-10 h-10 text-brand-white" />
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-4xl font-display font-black tracking-tighter italic">{user.displayName || 'EXPLORER'}</h2>
                            <p className="text-brand-black/30 text-[10px] font-black tracking-[0.4em] uppercase">SCENE ARCHIVIST • RANK 04</p>
                        </div>
                    </header>
                    
                    <div className="grid grid-cols-3 gap-4 border-y border-brand-black/5 py-10 text-center">
                        {[
                            { label: '저장함', value: savedSpots.length },
                            { label: '게시물', value: userScenes.length },
                            { label: '팔로잉', value: '482' }
                        ].map((stat) => (
                            <div key={stat.label} className="space-y-1">
                                <p className="text-3xl font-display font-black italic tracking-tighter">{stat.value}</p>
                                <p className="text-[9px] font-black text-brand-black/20 tracking-[0.2em]">{stat.label}</p>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div 
                            onClick={() => setViewMode('saved')}
                            className="group p-8 bg-white rounded-[40px] border border-brand-black/5 flex flex-col justify-between h-52 hover:border-brand-black/10 transition-all cursor-pointer"
                        >
                            <Heart className={cn("w-10 h-10 transition-colors", likedSpots.length > 0 ? "fill-red-500 text-red-500" : "text-brand-black/10 group-hover:text-red-500/20")} />
                            <div className="space-y-1">
                                <p className="text-[10px] font-black tracking-widest text-brand-black/20 uppercase">Collection</p>
                                <div className="flex items-center justify-between">
                                    <p className="font-display font-black text-xl italic tracking-tighter leading-none">SAVED SPOTS</p>
                                    <span className="text-[10px] font-black bg-brand-black/5 px-2 py-1 rounded-md">{savedSpots.length}</span>
                                </div>
                            </div>
                        </div>
                        <div 
                            onClick={() => setViewMode('mine')}
                            className="group p-8 bg-white rounded-[40px] border border-brand-black/5 flex flex-col justify-between h-52 hover:border-brand-black/10 transition-all cursor-pointer"
                        >
                            <Camera className={cn("w-10 h-10 transition-colors", userScenes.length > 0 ? "text-brand-black" : "text-brand-black/10 group-hover:text-brand-black/20")} />
                            <div className="space-y-1">
                                <p className="text-[10px] font-black tracking-widest text-brand-black/20 uppercase">Archive</p>
                                <div className="flex items-center justify-between">
                                    <p className="font-display font-black text-xl italic tracking-tighter leading-none">MY SCENES</p>
                                    <span className="text-[10px] font-black bg-brand-black/5 px-2 py-1 rounded-md">{userScenes.length}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <button 
                        onClick={() => auth.signOut()} 
                        className="w-full py-4 text-brand-black/20 text-[9px] font-black tracking-[0.6em] uppercase hover:text-red-500 transition-colors"
                    >
                        Terminated Session • Sign Out
                    </button>
                </div>
            )}
        </div>
    );
}

// --- Main App ---

const SplashScreen = ({ onComplete }: { onComplete: () => void }) => {
  return (
    <motion.div 
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } }}
      className="fixed inset-0 z-[100] bg-brand-ivory flex flex-col items-center justify-center p-8"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center gap-8"
      >
        <div className="relative">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            className="absolute -inset-8 border border-brand-black/5 rounded-full" 
          />
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 1 }}
          >
            <Camera className="w-20 h-20 text-brand-black" strokeWidth={1} />
          </motion.div>
        </div>
        <div className="text-center space-y-3">
          <motion.h1 
            initial={{ letterSpacing: "1em", opacity: 0 }}
            animate={{ letterSpacing: "0.4em", opacity: 1 }}
            transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
            className="font-display font-black text-5xl italic tracking-[0.4em] ml-[0.4em]"
          >
            SCENE
          </motion.h1>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 1 }}
            className="flex items-center justify-center gap-4"
          >
            <div className="h-[1px] w-8 bg-brand-black/20" />
            <p className="text-[10px] uppercase font-black tracking-[0.2em] text-brand-black/40">
              Your Daily Frame
            </p>
            <div className="h-[1px] w-8 bg-brand-black/20" />
          </motion.div>
        </div>
      </motion.div>
      
      <div className="absolute bottom-24 flex flex-col items-center gap-4">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="text-[9px] font-bold text-brand-black/20 tracking-widest uppercase"
        >
          Loading your perspective
        </motion.div>
        <div className="w-48 h-[1px] bg-brand-black/5 overflow-hidden">
          <motion.div 
            initial={{ x: "-100%" }}
            animate={{ x: "0%" }}
            transition={{ duration: 2.5, ease: "easeInOut" }}
            onAnimationComplete={onComplete}
            className="w-full h-full bg-brand-black/20"
          />
        </div>
      </div>
    </motion.div>
  );
};

const SouthKoreaMap = ({ selectedRegion, onSelect }: { selectedRegion: string, onSelect: (r: string) => void }) => {
  const regions = [
    { id: '경기도', name: '경기', path: 'M115 45 L130 38 L155 42 L180 50 L190 80 L200 95 L195 125 L175 138 L165 135 L155 125 L145 118 L135 122 L115 125 L110 115 L102 85 L115 45 Z M138 92 L142 88 L148 87 L152 90 L153 95 L148 101 L142 102 L137 97 Z', label: [145, 70] },
    { id: '서울특별시', name: '서울', path: 'M138 92 L142 88 L148 87 L152 90 L153 95 L148 101 L142 102 L137 97 Z', label: [145, 95] },
    { id: '인천광역시', name: '인천', path: 'M125 85 L120 88 L113 95 L110 102 L115 110 L125 113 L135 105 L132 92 Z', label: [118, 102] },
    { id: '강원도', name: '강원', path: 'M190 35 L225 32 L260 45 L285 75 L288 110 L275 160 L235 165 L205 155 L190 85 Z', label: [240, 95] },
    { id: '충청북도', name: '충북', path: 'M185 145 L215 150 L235 185 L225 220 L195 235 L175 220 L178 175 Z', label: [205, 190] },
    { id: '충청남도', name: '충남', path: 'M105 135 L145 128 L175 140 L180 170 L170 215 L155 245 L115 250 L100 205 L105 135 Z', label: [135, 190] },
    { id: '세종특별자치시', name: '세종', path: 'M165 165 L178 162 L182 172 L170 175 Z', label: [173, 168] },
    { id: '대전광역시', name: '대전', path: 'M165 185 L180 182 L185 195 L170 200 Z', label: [175, 192] },
    { id: '전라북도', name: '전북', path: 'M115 255 L155 250 L195 255 L200 300 L175 325 L125 325 L110 280 Z', label: [155, 290] },
    { id: '전라남도', name: '전남', path: 'M105 325 L155 315 L190 325 L195 365 L180 400 L125 410 L95 385 L100 330 Z', label: [145, 365] },
    { id: '광주광역시', name: '광주', path: 'M145 345 L163 342 L167 355 L150 358 Z', label: [156, 350] },
    { id: '경상북도', name: '경북', path: 'M240 170 L285 180 L300 270 L285 305 L245 300 L230 275 L235 230 Z', label: [270, 235] },
    { id: '대구광역시', name: '대구', path: 'M250 245 L273 245 L277 262 L255 268 Z', label: [263, 256] },
    { id: '경상남도', name: '경남', path: 'M200 305 L245 300 L285 315 L290 375 L250 405 L200 395 Z', label: [245, 355] },
    { id: '울산광역시', name: '울산', path: 'M285 310 L305 310 L310 330 L290 335 Z', label: [297, 323] },
    { id: '부산광역시', name: '부산', path: 'M265 375 L300 375 L300 395 L275 410 Z', label: [282, 392] },
    { id: '제주특별자치도', name: '제주', path: 'M140 435 L180 425 L220 435 L215 460 L160 470 L140 440 Z', label: [180, 450] },
    { id: '울릉군/독도', name: '울릉', path: 'M320 120 L332 118 L338 128 L325 135 Z M350 140 L362 138 L368 148 L355 155 Z', label: [330, 115] },
  ];

  return (
    <div className="relative w-full aspect-[3/4.5] flex items-center justify-center p-2 mb-8 select-none min-h-[400px]">
      <svg viewBox="0 0 380 480" className="w-full h-full drop-shadow-[0_4px_24px_rgba(0,0,0,0.06)]">
        {regions.map((reg, idx) => (
          <g 
            key={reg.id} 
            className="cursor-pointer group" 
          >
            <motion.path
              d={reg.path}
              onClick={() => onSelect(reg.id)}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ 
                opacity: 1, 
                scale: 1,
                fill: selectedRegion === reg.id ? '#000000' : '#ffffff',
                stroke: '#000000',
                strokeWidth: selectedRegion === reg.id ? 2 : 0.6
              }}
              whileHover={{ fill: selectedRegion === reg.id ? '#000000' : '#F2F2F7', strokeWidth: 2 }}
              transition={{ 
                type: "spring",
                stiffness: 400,
                damping: 30,
                delay: idx * 0.005 
              }}
            />
            {reg.label && (
              <text 
                x={reg.label[0]} 
                y={reg.label[1]} 
                textAnchor="middle" 
                className={cn(
                  "text-[7px] font-bold pointer-events-none select-none transition-colors",
                  selectedRegion === reg.id ? "fill-white" : "fill-brand-black/40"
                )}
              >
                {reg.name}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="absolute top-2 right-2 p-4 bg-white/80 backdrop-blur-3xl rounded-2xl border border-black/[0.03] shadow-lg pointer-events-none">
        <p className="text-[7px] font-bold uppercase tracking-[0.2em] text-brand-black/20 mb-1">Area Control</p>
        <p className="text-[13px] font-bold tracking-tight">
          {selectedRegion || "지역 선택"}
        </p>
      </div>
    </div>
  );
};

const OnboardingSurvey = ({ onComplete }: { onComplete: (data: any) => void }) => {
  const [step, setStep] = useState(0);
  const [surveyData, setSurveyData] = useState({
    region: '',
    district: '',
    style: '',
  });

  const steps = [
    {
      id: 'region',
      title: "당신의 활동 지역은\n어디인가요?",
      subtitle: "대한민국 지도에서 활동 지역을 선택해 주세요.",
      options: Object.keys(REGION_DATA),
    },
    {
      id: 'district',
      title: "세부 지역을\n선택해 주세요",
      subtitle: "당신의 시선이 머무는 구체적인 위치를 알려주세요.",
      options: surveyData.region ? [...REGION_DATA[surveyData.region]].sort() : [],
    },
    {
      id: 'style',
      title: "당신의 시각적\n취향은 무엇인가요?",
      subtitle: "당신의 감성을 정의하는 스타일을 선택해 주세요.",
      options: ['브루탈리즘', '레트로', '미니멀', '스트릿', '어반', '빈티지', '고프코어', '보헤미안', '클래식', '모던', '시티팝', '키치', '아메카지', '프렌치시크', 'Y2K', '올드머니'],
    }
  ];

  const currentStep = steps[step];

  const handleSelect = (option: string) => {
    const newData = { ...surveyData, [currentStep.id]: option };
    setSurveyData(newData);
    if (step < steps.length - 1) {
      if (currentStep.id === 'region') {
        setSurveyData(prev => ({ ...prev, region: option, district: '' }));
      }
      setStep(step + 1);
    } else {
      onComplete(newData);
    }
  };

  return (
    <motion.div 
      key="onboarding-survey"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-brand-ivory flex flex-col p-8 justify-between overflow-y-auto"
    >
      <div className="space-y-6 max-w-xl mx-auto w-full pt-12 shrink-0">
        <div className="flex gap-1.5 px-2">
          {steps.map((_, i) => (
            <div key={i} className={cn("h-1.5 flex-1 rounded-full transition-all", i <= step ? "bg-brand-black" : "bg-brand-black/5")} />
          ))}
        </div>
        <p className="text-[11px] font-bold tracking-widest text-brand-black/30 uppercase px-2">단계 {step + 1} / {steps.length}</p>
      </div>

      <div className="flex-1 flex flex-col justify-center py-8 min-h-0">
        <div className="max-w-xl mx-auto w-full overflow-y-auto custom-scrollbar px-2">
          <div className="space-y-3 mb-8">
            <h2 className="text-3xl font-bold tracking-tight leading-tight">
              {currentStep.title}
            </h2>
            <p className="text-brand-black/50 font-medium text-[15px]">{currentStep.subtitle}</p>
          </div>

          <div className="pb-10">
            {step === 0 ? (
              <div className="flex justify-center items-center py-4 min-h-[460px]">
                <SouthKoreaMap 
                  selectedRegion={surveyData.region} 
                  onSelect={handleSelect} 
                />
              </div>
            ) : (
              [...currentStep.options].sort().map((option) => (
                <button
                  key={option}
                  onClick={() => handleSelect(option)}
                  className="group relative flex items-center justify-between p-5 bg-white rounded-2xl border border-brand-black/[0.03] shadow-sm hover:border-brand-black/[0.08] transition-all text-left overflow-hidden active:scale-[0.98] mb-3 w-full"
                >
                  <span className="font-semibold text-[17px] tracking-tight relative z-10">{option}</span>
                  <div className="w-8 h-8 rounded-full bg-brand-black/5 flex items-center justify-center transition-transform group-hover:translate-x-0.5 relative z-10">
                    <ChevronRight className="w-4 h-4 text-brand-black/30" />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <footer className="flex justify-between items-center text-[10px] font-bold tracking-widest text-brand-black/30 uppercase max-w-xl mx-auto w-full pb-10">
        <span>PERSPECTIVE FRAMEWORK ®</span>
        {step > 0 && (
          <button 
            className="px-5 py-2 bg-white rounded-full border border-brand-black/5 text-brand-black font-semibold text-[12px] active:scale-95 transition-all" 
            onClick={() => setStep(step - 1)}
          >
            이전으로
          </button>
        )}
      </footer>
    </motion.div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState('explore');
  const [showSplash, setShowSplash] = useState(true);
  const [showSurvey, setShowSurvey] = useState(false);
  const [userPrefs, setUserPrefs] = useState<any>(null);
  const [likedSpots, setLikedSpots] = useState<number[]>([]);
  const [userScenes, setUserScenes] = useState<any[]>([]);
  const [exploreFilter, setExploreFilter] = useState<{ area?: string; query?: string } | null>(null);

  const toggleLike = (spotId: number) => {
    setLikedSpots(prev => 
      prev.includes(spotId) ? prev.filter(id => id !== spotId) : [...prev, spotId]
    );
  };

  const addUserScene = (scene: any) => {
    setUserScenes(prev => [scene, ...prev]);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab, exploreFilter]);

  const handleSurveyComplete = (data: any) => {
    setUserPrefs(data);
    setShowSurvey(false);
  };

  return (
    <div className="min-h-screen bg-brand-ivory pb-36 md:pt-28 md:pb-20 overflow-x-hidden">
      <AnimatePresence mode="wait">
        {showSplash && <SplashScreen onComplete={() => {
            setShowSplash(false);
            setShowSurvey(true);
        }} />}
        {showSurvey && <OnboardingSurvey onComplete={handleSurveyComplete} />}
      </AnimatePresence>

      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="max-w-screen-xl mx-auto px-4 md:px-8">
        <AnimatePresence mode="wait">
          {activeTab === 'explore' && (
            <motion.div 
              key="explore"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <ExploreTab likedSpots={likedSpots} toggleLike={toggleLike} userPrefs={userPrefs} initialFilter={exploreFilter || undefined} />
            </motion.div>
          )}

          {activeTab === 'near' && (
             <motion.div 
              key="near"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <NearTab />
            </motion.div>
          )}

          {activeTab === 'ootd' && (
            <motion.div 
              key="ootd"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <OOTDTab onExplore={(region) => {
                setExploreFilter({ area: region });
                setActiveTab('explore');
              }} />
            </motion.div>
          )}

          {activeTab === 'profile' && (
             <motion.div 
              key="profile"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <ProfileTab 
                likedSpots={likedSpots} 
                toggleLike={toggleLike}
                userScenes={userScenes}
                addUserScene={addUserScene}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
