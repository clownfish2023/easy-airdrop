// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AirdropDistributor.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/**
 * @title AirdropClaimDelegate
 * @dev EIP-7702实现合约，用于代付gas费的空投领取
 * 用户通过EIP-7702授权委托给这个合约，项目方可以代为执行领取操作
 */
contract AirdropClaimDelegate {
    
    // 防重放攻击的nonce
    mapping(address => uint256) public nonces;
    
    // 事件
    event DelegatedClaim(
        address indexed user,
        uint256 indexed projectId,
        uint256 amount,
        address indexed sponsor
    );

    /**
     * @dev 通过EIP-7702委托执行链上记录的代币领取
     * 这个函数会在用户的EOA地址上执行，但使用这个合约的代码
     */
    function claimOnchainDelegated(
        address _airdropContract,
        uint256 _projectId,
        uint256 _nonce,
        bytes calldata _signature
    ) external {
        // 验证nonce防止重放攻击
        require(_nonce == nonces[msg.sender], "Invalid nonce");
        nonces[msg.sender]++;
        
        // 验证签名
        bytes32 messageHash = keccak256(abi.encodePacked(
            "AIRDROP_CLAIM",
            _airdropContract,
            _projectId,
            _nonce,
            block.chainid
        ));
        
        bytes32 ethSignedMessageHash = MessageHashUtils.toEthSignedMessageHash(messageHash);
        address signer = ECDSA.recover(ethSignedMessageHash, _signature);
        require(signer == msg.sender, "Invalid signature");
        
        // 执行领取操作
        AirdropDistributor airdrop = AirdropDistributor(_airdropContract);
        airdrop.claimOnchain(_projectId);
        
        // 获取领取信息并触发事件
        (uint256 amount,) = airdrop.getUserClaimInfo(_projectId, msg.sender);
        
        emit DelegatedClaim(msg.sender, _projectId, amount, tx.origin);
    }
    
    /**
     * @dev 通过EIP-7702委托执行链下记录的代币领取
     */
    function claimOffchainDelegated(
        address _airdropContract,
        uint256 _projectId,
        uint256 _amount,
        bytes32[] calldata _merkleProof,
        uint256 _nonce,
        bytes calldata _signature
    ) external {
        // 验证nonce防止重放攻击
        require(_nonce == nonces[msg.sender], "Invalid nonce");
        nonces[msg.sender]++;
        
        // 验证签名
        bytes32 messageHash = keccak256(abi.encodePacked(
            "AIRDROP_CLAIM_OFFCHAIN",
            _airdropContract,
            _projectId,
            _amount,
            _nonce,
            block.chainid
        ));
        
        bytes32 ethSignedMessageHash = MessageHashUtils.toEthSignedMessageHash(messageHash);
        address signer = ECDSA.recover(ethSignedMessageHash, _signature);
        require(signer == msg.sender, "Invalid signature");
        
        // 执行领取操作
        AirdropDistributor airdrop = AirdropDistributor(_airdropContract);
        airdrop.claimOffchain(_projectId, _amount, _merkleProof);
        
        emit DelegatedClaim(msg.sender, _projectId, _amount, tx.origin);
    }
    
    /**
     * @dev 批量领取多个项目的代币
     * 利用EIP-7702的批量交易能力
     */
    function batchClaim(
        address[] calldata _airdropContracts,
        uint256[] calldata _projectIds,
        uint256[] calldata _amounts,
        bytes32[][] calldata _merkleProofs,
        bool[] calldata _isOffchain,
        uint256 _nonce,
        bytes calldata _signature
    ) external {
        require(_airdropContracts.length == _projectIds.length, "Array length mismatch");
        require(_projectIds.length == _amounts.length, "Array length mismatch");
        require(_amounts.length == _merkleProofs.length, "Array length mismatch");
        require(_merkleProofs.length == _isOffchain.length, "Array length mismatch");
        
        // 验证nonce防止重放攻击
        require(_nonce == nonces[msg.sender], "Invalid nonce");
        nonces[msg.sender]++;
        
        // 验证签名
        bytes32 messageHash = keccak256(abi.encodePacked(
            "BATCH_AIRDROP_CLAIM",
            keccak256(abi.encode(_airdropContracts, _projectIds, _amounts)),
            _nonce,
            block.chainid
        ));
        
        bytes32 ethSignedMessageHash = MessageHashUtils.toEthSignedMessageHash(messageHash);
        address signer = ECDSA.recover(ethSignedMessageHash, _signature);
        require(signer == msg.sender, "Invalid signature");
        
        // 批量执行领取操作
        for (uint256 i = 0; i < _airdropContracts.length; i++) {
            AirdropDistributor airdrop = AirdropDistributor(_airdropContracts[i]);
            
            if (_isOffchain[i]) {
                airdrop.claimOffchain(_projectIds[i], _amounts[i], _merkleProofs[i]);
            } else {
                airdrop.claimOnchain(_projectIds[i]);
            }
            
            emit DelegatedClaim(msg.sender, _projectIds[i], _amounts[i], tx.origin);
        }
    }
    
    /**
     * @dev 获取用户的当前nonce
     */
    function getNonce(address _user) external view returns (uint256) {
        return nonces[_user];
    }
    
    /**
     * @dev 生成链上领取的消息哈希
     */
    function getOnchainClaimMessageHash(
        address _airdropContract,
        uint256 _projectId,
        uint256 _nonce
    ) external view returns (bytes32) {
        bytes32 messageHash = keccak256(abi.encodePacked(
            "AIRDROP_CLAIM",
            _airdropContract,
            _projectId,
            _nonce,
            block.chainid
        ));
        
        return MessageHashUtils.toEthSignedMessageHash(messageHash);
    }
    
    /**
     * @dev 生成链下领取的消息哈希
     */
    function getOffchainClaimMessageHash(
        address _airdropContract,
        uint256 _projectId,
        uint256 _amount,
        uint256 _nonce
    ) external view returns (bytes32) {
        bytes32 messageHash = keccak256(abi.encodePacked(
            "AIRDROP_CLAIM_OFFCHAIN",
            _airdropContract,
            _projectId,
            _amount,
            _nonce,
            block.chainid
        ));
        
        return MessageHashUtils.toEthSignedMessageHash(messageHash);
    }
    
    /**
     * @dev 生成批量领取的消息哈希
     */
    function getBatchClaimMessageHash(
        address[] calldata _airdropContracts,
        uint256[] calldata _projectIds,
        uint256[] calldata _amounts,
        uint256 _nonce
    ) external view returns (bytes32) {
        bytes32 messageHash = keccak256(abi.encodePacked(
            "BATCH_AIRDROP_CLAIM",
            keccak256(abi.encode(_airdropContracts, _projectIds, _amounts)),
            _nonce,
            block.chainid
        ));
        
        return MessageHashUtils.toEthSignedMessageHash(messageHash);
    }
} 