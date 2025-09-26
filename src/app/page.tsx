'use client' // 클라이언트 컴포넌트 선언

import { useState, useEffect, useCallback } from 'react'
import {
  incrementCounter,
  decrementCounter,
  resetCounter,
  getSignedContract,
} from '@/lib/counterContract'
import { ethers } from 'ethers'

export default function Home() {
  const [counter, setCounter] = useState<number | null>(null)
  const [address, setAddress] = useState<string | null>(null)
  const [ownerAddress, setOwnerAddress] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const getErrorMessage = (e: unknown): string => {
    if (e instanceof Error) return e.message
    if (typeof e === 'string') return e
    try {
      return JSON.stringify(e)
    } catch {
      return '알 수 없는 오류'
    }
  }

  // 카운터 값 및 컨트랙트 정보 조회
  const fetchContractData = useCallback(async () => {
    try {
      const contract = await getSignedContract()
      // owner 주소 조회
      const owner: string = await contract.owner()
      setOwnerAddress(owner)

      // 카운터 값 조회
      const value = await contract.getCounter()
      setCounter(Number(value))
      setError(null)
    } catch (err) {
      console.error('컨트랙트 데이터 조회 오류:', err)
      // setError("컨트랙트 정보를 불러오는 데 실패했습니다.");
    }
  }, [])

  // 지갑 연결 함수
  const connectWallet = async () => {
    setLoading(true)
    try {
      if (!window.ethereum) {
        setError('MetaMask를 설치해주세요.')
        return
      }

      const provider = new ethers.BrowserProvider(window.ethereum)
      const accounts: string[] = await provider.send('eth_requestAccounts', [])

      if (accounts.length > 0) {
        setAddress(accounts[0])
        await fetchContractData() // 연결 후 컨트랙트 정보 조회
      }
      setError(null)
    } catch (err: unknown) {
      console.error('지갑 연결 오류:', err)
      setError(`지갑 연결 실패: ${getErrorMessage(err)}`)
    } finally {
      setLoading(false)
    }
  }

  // Increment 처리
  const handleIncrement = async () => {
    if (!address) return setError('지갑을 먼저 연결해주세요.')
    setLoading(true)
    try {
      await incrementCounter()
      await fetchContractData() // 트랜잭션 완료 후 값 새로고침
    } catch (err: unknown) {
      console.error('Increment 오류:', err)
      setError(
        `Increment 트랜잭션 실패: ${
          getErrorMessage(err) || '사용자가 거부했거나 오류 발생'
        }`
      )
    } finally {
      setLoading(false)
    }
  }

  // Decrement 처리
  const handleDecrement = async () => {
    if (!address) return setError('지갑을 먼저 연결해주세요.')
    setLoading(true)
    try {
      await decrementCounter()
      await fetchContractData()
    } catch (err: unknown) {
      console.error('Decrement 오류:', err)
      setError(
        `Decrement 트랜잭션 실패: ${
          getErrorMessage(err) || '사용자가 거부했거나 오류 발생'
        }`
      )
    } finally {
      setLoading(false)
    }
  }

  // Reset 처리 (OnlyOwner 검증)
  const handleReset = async () => {
    if (!address) return setError('지갑을 먼저 연결해주세요.')
    if (address?.toLowerCase() !== ownerAddress?.toLowerCase()) {
      return setError('리셋은 컨트랙트 소유자만 가능합니다.')
    }

    setLoading(true)
    try {
      await resetCounter()
      await fetchContractData()
    } catch (err: unknown) {
      console.error('Reset 오류:', err)
      setError(`Reset 트랜잭션 실패: ${getErrorMessage(err)}`)
    } finally {
      setLoading(false)
    }
  }

  // 초기 로드 시 연결 시도
  useEffect(() => {
    if (window.ethereum) {
      connectWallet()
    }
  }, [])

  // 지갑 주소와 Owner 주소 비교
  const isOwner = address?.toLowerCase() === ownerAddress?.toLowerCase()

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-gray-50">
      <div className="bg-white p-10 rounded-xl shadow-2xl w-full max-w-lg">
        <h1 className="text-3xl font-bold mb-6 text-center text-gray-800">
          Sepolia Counter DApp
        </h1>

        {/* 지갑 상태 및 컨트랙트 Owner 정보 */}
        <div className="mb-6 p-4 border rounded-lg bg-gray-100 text-sm">
          <p className="mb-2">
            Owner Address:{' '}
            <span className="font-mono text-xs text-indigo-600">
              {ownerAddress ?? '...'}
            </span>
          </p>
          {address ? (
            <p className="text-green-600 font-semibold truncate">
              ✅ Connected: {address}{' '}
              {isOwner && (
                <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-0.5 rounded-full">
                  Owner
                </span>
              )}
            </p>
          ) : (
            <button
              onClick={connectWallet}
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition duration-150 disabled:bg-indigo-400"
            >
              {loading ? '연결 중...' : 'Connect MetaMask Wallet'}
            </button>
          )}
        </div>

        {/* 카운터 값 영역 */}
        <div className="text-center mb-8 bg-indigo-50 p-6 rounded-lg">
          <h2 className="text-xl text-indigo-800 mb-2">
            Current Counter Value:
          </h2>
          <p className="text-7xl font-extrabold text-indigo-600">
            {counter !== null ? counter : '...'}
          </p>
        </div>

        {/* 액션 버튼 영역 */}
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={handleIncrement}
            disabled={loading || !address}
            className="bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition duration-150 disabled:bg-gray-400 font-bold shadow-md"
          >
            {loading && address ? 'Sending TX...' : '➕ Increment'}
          </button>
          <button
            onClick={handleDecrement}
            disabled={loading || !address}
            className="bg-yellow-500 text-white py-3 rounded-lg hover:bg-yellow-600 transition duration-150 disabled:bg-gray-400 font-bold shadow-md"
          >
            {loading && address ? 'Sending TX...' : '➖ Decrement'}
          </button>
        </div>

        {/* Reset 버튼은 아래 줄에 단독 배치 */}
        <div className="mt-4">
          <button
            onClick={handleReset}
            disabled={loading || !address || !isOwner}
            className={`w-full py-3 rounded-lg transition duration-150 font-bold shadow-md ${
              isOwner
                ? 'bg-red-500 text-white hover:bg-red-600'
                : 'bg-red-200 text-red-500 cursor-not-allowed'
            }`}
            title={
              !isOwner ? 'Only the contract owner can reset.' : 'Reset Counter'
            }
          >
            Reset (Owner Only)
          </button>
        </div>

        {/* 새로고침 버튼 */}
        <button
          onClick={fetchContractData}
          disabled={loading}
          className="w-full mt-4 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition duration-150 disabled:bg-gray-400 font-semibold"
        >
          🔄 Fetch Latest Data
        </button>

        {/* 오류 메시지 */}
        {error && (
          <p className="text-sm text-red-500 mt-4 p-2 bg-red-100 rounded border border-red-300">
            {error}
          </p>
        )}
      </div>
    </main>
  )
}
