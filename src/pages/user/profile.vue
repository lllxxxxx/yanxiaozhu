<template>
  <view class="profile-page">
    <!-- 用户 Header (Minimalist) -->
    <view class="user-card-section">
      <view class="user-info-card">
        <view class="avatar-box" @tap="userInfo.nickname ? chooseAvatar : handleLoginClick">
          <image v-if="userInfo.avatar" :src="userInfo.avatar" mode="aspectFill" class="real-avatar" />
          <image v-else src="/static/logo.png" mode="aspectFill" class="real-avatar placeholder" />
          <view class="camera-badge" v-if="userInfo.nickname">
            <wd-icon name="camera" size="20rpx" color="#fff" />
          </view>
        </view>
        
        <view class="name-content">
          <view class="top-row">
            <text class="nick">{{ userInfo.nickname || '未登录' }}</text>
            <view 
              v-if="!userInfo.nickname" 
              class="login-pill"
              @tap="handleLoginClick"
            >
              <text>立即登录</text>
            </view>
            <view v-else class="logout-btn" @tap="handleLogout">
              <text>退出</text>
            </view>
          </view>
          <view class="target-summary" v-if="userInfo.target && userInfo.nickname" @tap="showTargetDialog = true">
            <text>{{ userInfo.target.school || '目标院校' }} · {{ userInfo.target.score || '--' }}分</text>
            <wd-icon name="arrow-right" size="20rpx" color="#C7C7CC" />
          </view>
          <view v-else-if="userInfo.nickname" class="add-target-link" @tap="showTargetDialog = true">
            <wd-icon name="add" size="24rpx" color="#007AFF" />
            <text>添加考研目标</text>
          </view>
          <view v-else class="login-hint">
            <text>登录后可使用完整功能</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 最近收藏 (Card Row) -->
    <view class="section-box" v-if="favoriteSchools.length > 0">
      <view class="box-head">
        <text>院校收藏</text>
        <view class="more" @tap="goToFavorites">全部 <wd-icon name="arrow-right" size="20rpx" /></view>
      </view>
      <scroll-view scroll-x class="fav-scroll" :show-scrollbar="false">
        <view class="fav-flex">
          <view v-for="s in favoriteSchools.slice(0, 3)" :key="s.name" class="fav-mini-card" @tap="goToSchoolDetail(s)">
            <view class="mini-logo">{{ s.name.charAt(0) }}</view>
            <text class="mini-name">{{ s.name }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 功能菜单 (Clean Group) -->
    <view class="menu-grid">
      <view class="menu-item" @tap="goToFavorites">
        <view class="menu-icon"><wd-icon name="star" size="40rpx" color="#FFCC00" /></view>
        <text class="menu-label">我的收藏</text>
        <view class="menu-value" v-if="favoriteSchools.length">{{ favoriteSchools.length }}</view>
      </view>
      <view class="menu-item" @tap="goToChatHistory">
        <view class="menu-icon"><wd-icon name="chat" size="40rpx" color="#007AFF" /></view>
        <text class="menu-label">咨询历史</text>
        <view class="menu-value" v-if="chatHistoryCount">{{ chatHistoryCount }}</view>
      </view>
      <view class="menu-item" @tap="showAbout">
        <view class="menu-icon"><wd-icon name="info-circle" size="40rpx" color="#86868B" /></view>
        <text class="menu-label">关于研小助</text>
      </view>
    </view>

    <!-- 弹窗设置 -->
    <wd-popup v-model="showTargetDialog" position="bottom" custom-style="border-radius: 32rpx 32rpx 0 0">
      <view class="popup-form">
        <view class="popup-title">设置目标</view>
        <view class="form-group">
          <text class="label">目标院校</text>
          <input v-model="targetForm.school" class="p-input" placeholder="例如: 北京大学" />
        </view>
        <view class="form-group">
          <text class="label">预期分数</text>
          <input v-model="targetForm.score" type="number" class="p-input" placeholder="例如: 380" />
        </view>
        <view class="btn-group">
          <view class="main-btn black" @tap="saveTarget">保存设置</view>
        </view>
      </view>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'

const userInfo = ref<any>({})
const favoriteSchools = ref<any[]>([])
const chatHistoryCount = ref(0)
const showTargetDialog = ref(false)
const targetForm = ref({ school: '', score: '' })

onShow(() => {
  loadUserData()
})

function loadUserData() {
  const savedUser = uni.getStorageSync('user_info')
  if (savedUser) {
    userInfo.value = savedUser
    targetForm.value = { school: savedUser.target?.school || '', score: savedUser.target?.score || '' }
  } else {
    userInfo.value = {}
  }
  favoriteSchools.value = uni.getStorageSync('fav_schools') || []
  chatHistoryCount.value = (uni.getStorageSync('chat_history') || []).length
}

// 点击头像（已登录时更换头像，未登录时触发登录）
function chooseAvatar() {
  if (!userInfo.value.nickname) {
    // 未登录，提示先登录
    uni.showToast({
      title: '请先登录',
      icon: 'none'
    })
    return
  }
  
  // 已登录，可以选择更换头像
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      userInfo.value.avatar = res.tempFilePaths[0]
      saveUserInfo()
      uni.showToast({
        title: '头像已更新',
        icon: 'success'
      })
    }
  })
}

// 点击登录
function handleLoginClick() {
  // Uni-app 推荐方式：在点击事件中调用 getUserProfile
  uni.getUserProfile({
    desc: '用于完善会员资料',
    success: (res) => {
      console.log('获取用户信息成功:', res)
      const { userInfo: wechatInfo } = res
      
      userInfo.value = {
        nickname: wechatInfo.nickName || '微信用户',
        avatar: wechatInfo.avatarUrl || '',
        loginTime: new Date().getTime()
      }
      
      saveUserInfo()
      
      uni.showToast({
        title: '登录成功',
        icon: 'success'
      })
      
      loadUserData()
    },
    fail: (err) => {
      console.error('获取用户信息失败:', err)
      // 如果 getUserProfile 失败（可能是基础库版本太高被禁用），回退到简单登录
      if (err.errMsg.includes('fail API') || err.errMsg.includes('deprecated')) {
        handleSimpleLogin()
      } else {
        uni.showToast({
          title: '登录已取消',
          icon: 'none'
        })
      }
    }
  })
}

// 兜底登录（当微信 API 不可用时）
function handleSimpleLogin() {
  userInfo.value = {
    nickname: '考研同学',
    avatar: '',
    loginTime: new Date().getTime()
  }
  saveUserInfo()
  loadUserData()
  uni.showToast({
    title: '已快捷登录',
    icon: 'success'
  })
}

// 退出登录
function handleLogout() {
  uni.showModal({
    title: '确认退出',
    content: '退出后需要重新登录才能使用完整功能',
    success: (res) => {
      if (res.confirm) {
        // 清除用户信息
        uni.removeStorageSync('user_info')
        userInfo.value = {}
        targetForm.value = { school: '', score: '' }
        
        uni.showToast({
          title: '已退出登录',
          icon: 'success'
        })
      }
    }
  })
}

// 保存用户信息
function saveUserInfo() {
  try {
    uni.setStorageSync('user_info', userInfo.value)
  } catch (error) {
    console.error('保存用户信息失败:', error)
    uni.showToast({
      title: '保存失败',
      icon: 'none'
    })
  }
}

function saveTarget() {
  if (!userInfo.value.nickname) {
    uni.showToast({
      title: '请先登录',
      icon: 'none'
    })
    return
  }
  
  userInfo.value.target = { school: targetForm.value.school, score: targetForm.value.score }
  saveUserInfo()
  showTargetDialog.value = false
  uni.showToast({ title: '已更新' })
}

function goToFavorites() { uni.navigateTo({ url: '/subpkg_user/pages/user/favorites' }) }
function goToChatHistory() { uni.navigateTo({ url: '/subpkg_user/pages/user/history' }) }
function goToSchoolDetail(s: any) { uni.navigateTo({ url: `/subpkg_school/detail?school_code=${s.code}&name=${s.name}` }) }

function showAbout() {
  uni.showModal({ title: '关于', content: '研小助 v1.2.0\n考研人的智能信息助手。', showCancel: false })
}
</script>

<style lang="scss" scoped>
.profile-page {
  min-height: 100vh;
  background-color: #F7F7F8;
  padding: 32rpx;
}

.user-card-section {
  margin-bottom: 48rpx;
  padding-top: 40rpx;
}

.user-info-card {
  background: #FFFFFF;
  border-radius: 32rpx;
  padding: 40rpx;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.02);
  display: flex;
  align-items: center;
  gap: 32rpx;
}

.avatar-box {
  position: relative;
  width: 120rpx;
  height: 120rpx;
  
  .real-avatar { width: 100%; height: 100%; border-radius: 50%; }
  .avatar-text-placeholder {
    width: 100%; height: 100%; border-radius: 50%; background: #F2F2F7; color: #007AFF; display: flex; align-items: center; justify-content: center; font-size: 48rpx; font-weight: 600;
  }
  .camera-badge {
    position: absolute; bottom: 0; right: 0; width: 40rpx; height: 40rpx; background: #000; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 4rpx solid #fff;
  }
}

.name-content {
  flex: 1;
  .top-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8rpx; }
  .nick { font-size: 36rpx; font-weight: 600; color: #1D1D1F; }
  .login-pill { 
    font-size: 24rpx; 
    background: #1D1D1F; 
    color: #fff; 
    padding: 0 32rpx; 
    height: 60rpx; 
    border-radius: 30rpx; 
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 500;
    transition: all 0.2s ease;
    
    &:active {
      opacity: 0.8;
      transform: scale(0.95);
    }
  }
  
  .logout-btn {
    font-size: 24rpx;
    color: #86868B;
    padding: 8rpx 16rpx;
    background: #F2F2F7;
    border-radius: 20rpx;
    
    &:active {
      background: #E5E5EA;
    }
  }
  
  .login-hint {
    font-size: 22rpx;
    color: #C7C7CC;
    margin-top: 8rpx;
  }
}

.target-summary {
  display: flex; align-items: center; gap: 8rpx; font-size: 24rpx; color: #86868B;
}

.add-target-link {
  display: flex; align-items: center; gap: 8rpx; font-size: 24rpx; color: #007AFF; font-weight: 500;
}

.section-box {
  background: #fff; border-radius: 24rpx; padding: 32rpx; margin-bottom: 32rpx; box-shadow: 0 2rpx 10rpx rgba(0,0,0,0.01);
}

.box-head {
  display: flex; justify-content: space-between; align-items: center; margin-bottom: 24rpx; font-size: 28rpx; font-weight: 600; color: #1D1D1F;
  .more { font-size: 24rpx; color: #86868B; font-weight: 400; display: flex; align-items: center; gap: 4rpx; }
}

.fav-scroll { white-space: nowrap; }
.fav-flex { display: inline-flex; gap: 20rpx; }
.fav-mini-card {
  width: 140rpx; text-align: center;
  .mini-logo { width: 80rpx; height: 80rpx; background: #F2F2F7; border-radius: 16rpx; margin: 0 auto 12rpx; display: flex; align-items: center; justify-content: center; color: #007AFF; font-weight: 600; }
  .mini-name { font-size: 22rpx; color: #3A3A3C; display: block; overflow: hidden; text-overflow: ellipsis; }
}

.menu-grid {
  display: flex; flex-direction: column; gap: 2rpx; background: #E5E5EA; border-radius: 24rpx; overflow: hidden; border: 1rpx solid #E5E5EA;
}

.menu-item {
  background: #fff; height: 110rpx; padding: 0 32rpx; display: flex; align-items: center; gap: 24rpx;
  &:active { background: #F9F9FB; }
  .menu-icon { width: 40rpx; display: flex; justify-content: center; }
  .menu-label { flex: 1; font-size: 30rpx; color: #1D1D1F; }
  .menu-value { font-size: 24rpx; color: #86868B; background: #F2F2F7; padding: 4rpx 16rpx; border-radius: 20rpx; }
}

// 弹窗表单复用
.popup-form { padding: 48rpx 40rpx calc(40rpx + env(safe-area-inset-bottom)); }
.popup-title { font-size: 36rpx; font-weight: 600; color: #1D1D1F; margin-bottom: 48rpx; }
.form-group { margin-bottom: 32rpx; .label { font-size: 26rpx; color: #86868B; display: block; margin-bottom: 16rpx; } }
.p-input { height: 88rpx; background: #F2F2F7; border-radius: 20rpx; padding: 0 32rpx; font-size: 30rpx; }
.btn-group { margin-top: 60rpx; .main-btn { height: 100rpx; background: #007AFF; color: #fff; border-radius: 50rpx; display: flex; align-items: center; justify-content: center; font-size: 32rpx; font-weight: 600; &.black { background: #000; } &:active { opacity: 0.9; transform: scale(0.98); } } }
</style>


