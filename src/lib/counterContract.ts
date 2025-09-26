import {
  Contract,
  BrowserProvider,
  type Signer,
  type Eip1193Provider,
} from 'ethers'
import CounterABI from '@/lib/Counter.json' // '@/lib'는 src/lib을 가리키는 경로 별칭입니다.

// 🚨 여기에 배포된 컨트랙트 주소를 입력하세요.
const CONTRACT_ADDRESS = '0x3f54e25a7e051edd7372a1653a0bacf92c8a6850'
const CONTRACT_ABI = CounterABI.abi

// Signer와 연결된 Contract 인스턴스를 가져옵니다. (상태 변경 함수 호출용)
export async function getSignedContract(): Promise<Contract> {
  if (typeof window === 'undefined') {
    throw new Error('MetaMask (or other wallet) is not installed.')
  }

  const ethereumProvider = (window as unknown as { ethereum?: unknown })
    .ethereum
  if (!ethereumProvider) {
    throw new Error('MetaMask (or other wallet) is not installed.')
  }

  // MetaMask를 Ethers.js Provider로 사용
  const provider = new BrowserProvider(ethereumProvider as Eip1193Provider)

  // 사용자에게 지갑 연결 요청 및 Signer 획득
  const signer: Signer = await provider.getSigner()

  // Signer와 연결된 Contract 인스턴스 생성
  const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer)

  return contract
}

/**
 * 현재 카운터 값을 조회하는 함수
 * @returns {Promise<number>} 현재 카운터 값
 */
export async function getCounterValue(): Promise<number> {
  const contract = await getSignedContract()

  // 컨트랙트 함수 호출 (view 함수)
  const value: bigint = await contract.getCounter()

  // BigInt를 Number로 변환하여 반환
  return Number(value)
}

/**
 * 카운터 값을 증가시키는 함수
 */
export async function incrementCounter(): Promise<void> {
  const contract = await getSignedContract()

  // 상태 변경 트랜잭션 전송
  const tx = await contract.incrementCounter()

  // 트랜잭션이 블록에 포함될 때까지 대기
  await tx.wait()
}

/**
 * 카운터 값을 감소시키는 함수
 */
export async function decrementCounter(): Promise<void> {
  const contract = await getSignedContract()

  const tx = await contract.decrementCounter()

  await tx.wait()
}

/**
 * 카운터 값을 0으로 리셋하는 함수 (OnlyOwner)
 */
export async function resetCounter(): Promise<void> {
  const contract = await getSignedContract()

  // resetCounter 함수는 onlyOwner로 보호되어 있습니다.
  const tx = await contract.resetCounter()

  await tx.wait()
}
