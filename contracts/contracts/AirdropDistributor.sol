// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AirdropDistributor
 * @dev Airdrop distribution contract supporting both on-chain direct recording and off-chain Merkle tree methods
 */
contract AirdropDistributor is Ownable, ReentrancyGuard {
    
    enum RecordType { ONCHAIN, OFFCHAIN }
    
    struct AirdropProject {
        string name;                    // Project name
        string description;             // Project description
        string logoUrl;                 // Logo URL
        string websiteUrl;              // Website URL
        string[] socialMediaUrls;       // Social media URLs array (Twitter, Telegram, Discord, etc.)
        IERC20 token;                   // Token contract address
        uint256 queryDeadline;          // Query deadline
        RecordType recordType;          // Record type
        bytes32 merkleRoot;             // Merkle tree root (used for off-chain method)
        bool isActive;                  // Whether the project is active
        address creator;                // Project creator
        uint256 totalAmount;            // Total airdrop amount
        uint256 claimedAmount;          // Claimed amount
        bool sponsorGas;                // Whether gas fees are sponsored by the project
        uint256 gasDeposit;             // Pre-deposited amount for gas fee sponsorship
    }
    
    struct UserClaim {
        uint256 amount;                 // Claimable amount
        bool claimed;                   // Whether claimed
    }
    
    // Mapping from project ID to project information
    mapping(uint256 => AirdropProject) public projects;
    
    // On-chain records: project ID -> user address -> claim information
    mapping(uint256 => mapping(address => UserClaim)) public onchainClaims;
    
    // Off-chain records: project ID -> user address -> whether claimed
    mapping(uint256 => mapping(address => bool)) public offchainClaimed;
    
    // Project counter
    uint256 public projectCounter;
    
    // Events
    event ProjectCreated(
        uint256 indexed projectId, 
        string name, 
        address indexed token, 
        address indexed creator
    );
    
    event TokensClaimed(
        uint256 indexed projectId, 
        address indexed user, 
        uint256 amount
    );
    
    event UserAmountSet(
        uint256 indexed projectId,
        address indexed user,
        uint256 amount
    );
    
    event MerkleRootUpdated(
        uint256 indexed projectId,
        bytes32 merkleRoot
    );
    
    event ProjectUpdated(
        uint256 indexed projectId,
        string name,
        address indexed token
    );
    
    event GasSponsored(
        uint256 indexed projectId,
        address indexed user,
        uint256 gasUsed,
        uint256 gasPrice,
        uint256 gasCost
    );
    
    event GasDepositAdded(
        uint256 indexed projectId,
        uint256 amount
    );
    
    constructor(address initialOwner) Ownable(initialOwner) {}
    
    /**
     * @dev Create airdrop project
     */
    function createProject(
        string memory _name,
        string memory _description,
        string memory _logoUrl,
        string memory _websiteUrl,
        string[] memory _socialMediaUrls,
        address _token,
        uint256 _queryDeadline,
        RecordType _recordType,
        uint256 _totalAmount,
        bool _sponsorGas
    ) external payable returns (uint256) {
        require(_token != address(0), "Token address cannot be zero");
        require(_queryDeadline > block.timestamp, "Deadline must be in the future");
        require(_totalAmount > 0, "Total amount must be greater than 0");
        
        uint256 projectId = projectCounter++;
        
        projects[projectId] = AirdropProject({
            name: _name,
            description: _description,
            logoUrl: _logoUrl,
            websiteUrl: _websiteUrl,
            socialMediaUrls: _socialMediaUrls,
            token: IERC20(_token),
            queryDeadline: _queryDeadline,
            recordType: _recordType,
            merkleRoot: bytes32(0),
            isActive: true,
            creator: msg.sender,
            totalAmount: _totalAmount,
            claimedAmount: 0,
            sponsorGas: _sponsorGas,
            gasDeposit: msg.value
        });
        
        // Transfer tokens to contract
        IERC20(_token).transferFrom(msg.sender, address(this), _totalAmount);
        
        emit ProjectCreated(projectId, _name, _token, msg.sender);
        
        return projectId;
    }
    
    /**
     * @dev Update project information
     */
    function updateProject(
        uint256 _projectId,
        string memory _name,
        string memory _description,
        string memory _logoUrl,
        string memory _websiteUrl,
        string[] memory _socialMediaUrls,
        address _token,
        uint256 _queryDeadline,
        uint256 _totalAmount,
        bool _sponsorGas
    ) external payable {
        AirdropProject storage project = projects[_projectId];
        require(project.isActive, "Project not active");
        require(msg.sender == project.creator || msg.sender == owner(), "Not authorized");
        require(_token != address(0), "Token address cannot be zero");
        require(_queryDeadline > block.timestamp, "Deadline must be in the future");
        require(_totalAmount >= project.totalAmount, "Cannot decrease total amount");
        
        // If totalAmount is increased, need to transfer additional tokens
        if (_totalAmount > project.totalAmount) {
            uint256 additionalAmount = _totalAmount - project.totalAmount;
            IERC20(_token).transferFrom(msg.sender, address(this), additionalAmount);
        }
        
        // If token address is changed, need to handle transfer of remaining tokens
        if (address(project.token) != _token) {
            uint256 remainingAmount = project.totalAmount - project.claimedAmount;
            if (remainingAmount > 0) {
                // Return old tokens to caller
                project.token.transfer(msg.sender, remainingAmount);
                // Transfer new tokens
                IERC20(_token).transferFrom(msg.sender, address(this), _totalAmount);
            }
            project.token = IERC20(_token);
        }
        
        // Update project information
        project.name = _name;
        project.description = _description;
        project.logoUrl = _logoUrl;
        project.websiteUrl = _websiteUrl;
        project.socialMediaUrls = _socialMediaUrls;
        project.queryDeadline = _queryDeadline;
        project.totalAmount = _totalAmount;
        project.sponsorGas = _sponsorGas;
        
        // If gas sponsorship is enabled, add gas deposit amount
        if (_sponsorGas) {
            project.gasDeposit += msg.value;
        }
        
        emit ProjectUpdated(_projectId, _name, _token);
    }
    
    /**
     * @dev Set claimable amount for user (on-chain record method)
     */
    function setUserAmount(
        uint256 _projectId,
        address _user,
        uint256 _amount
    ) external {
        AirdropProject storage project = projects[_projectId];
        require(project.isActive, "Project not active");
        require(project.recordType == RecordType.ONCHAIN, "Not onchain record type");
        require(msg.sender == project.creator || msg.sender == owner(), "Not authorized");
        require(block.timestamp <= project.queryDeadline, "Query deadline passed");
        
        onchainClaims[_projectId][_user] = UserClaim({
            amount: _amount,
            claimed: false
        });
        
        emit UserAmountSet(_projectId, _user, _amount);
    }
    
    /**
     * @dev Batch set claimable amounts for users (on-chain record method)
     */
    function batchSetUserAmounts(
        uint256 _projectId,
        address[] calldata _users,
        uint256[] calldata _amounts
    ) external {
        require(_users.length == _amounts.length, "Arrays length mismatch");
        
        AirdropProject storage project = projects[_projectId];
        require(project.isActive, "Project not active");
        require(project.recordType == RecordType.ONCHAIN, "Not onchain record type");
        require(msg.sender == project.creator || msg.sender == owner(), "Not authorized");
        require(block.timestamp <= project.queryDeadline, "Query deadline passed");
        
        for (uint256 i = 0; i < _users.length; i++) {
            onchainClaims[_projectId][_users[i]] = UserClaim({
                amount: _amounts[i],
                claimed: false
            });
            
            emit UserAmountSet(_projectId, _users[i], _amounts[i]);
        }
    }
    
    /**
     * @dev Set Merkle tree root (off-chain record method)
     */
    function setMerkleRoot(uint256 _projectId, bytes32 _merkleRoot) external {
        AirdropProject storage project = projects[_projectId];
        require(project.isActive, "Project not active");
        require(project.recordType == RecordType.OFFCHAIN, "Not offchain record type");
        require(msg.sender == project.creator || msg.sender == owner(), "Not authorized");
        require(block.timestamp > project.queryDeadline, "Query deadline not passed");
        
        project.merkleRoot = _merkleRoot;
        
        emit MerkleRootUpdated(_projectId, _merkleRoot);
    }
    
    /**
     * @dev Claim tokens (on-chain record method)
     */
    function claimOnchain(uint256 _projectId) external nonReentrant {
        AirdropProject storage project = projects[_projectId];
        require(project.isActive, "Project not active");
        require(project.recordType == RecordType.ONCHAIN, "Not onchain record type");
        
        UserClaim storage userClaim = onchainClaims[_projectId][msg.sender];
        require(userClaim.amount > 0, "No tokens to claim");
        require(!userClaim.claimed, "Already claimed");
        
        userClaim.claimed = true;
        project.claimedAmount += userClaim.amount;
        
        project.token.transfer(msg.sender, userClaim.amount);
        
        emit TokensClaimed(_projectId, msg.sender, userClaim.amount);
    }
    
    /**
     * @dev Claim tokens (off-chain record method)
     */
    function claimOffchain(
        uint256 _projectId,
        uint256 _amount,
        bytes32[] calldata _merkleProof
    ) external nonReentrant {
        AirdropProject storage project = projects[_projectId];
        require(project.isActive, "Project not active");
        require(project.recordType == RecordType.OFFCHAIN, "Not offchain record type");
        require(project.merkleRoot != bytes32(0), "Merkle root not set");
        require(!offchainClaimed[_projectId][msg.sender], "Already claimed");
        
        // Verify Merkle proof
        bytes32 leaf = keccak256(abi.encodePacked(msg.sender, _amount));
        require(
            MerkleProof.verify(_merkleProof, project.merkleRoot, leaf),
            "Invalid merkle proof"
        );
        
        offchainClaimed[_projectId][msg.sender] = true;
        project.claimedAmount += _amount;
        
        project.token.transfer(msg.sender, _amount);
        
        emit TokensClaimed(_projectId, msg.sender, _amount);
    }
    
    /**
     * @dev Get delegate contract address for project (for EIP-7702)
     */
    function getDelegateContract() external pure returns (address) {
        // Return deployed AirdropClaimDelegate contract address
        // This address needs to be updated during actual deployment
        return address(0); // Placeholder, needs to be updated after deployment
    }
    
    /**
     * @dev Add gas deposit amount for project
     */
    function addGasDeposit(uint256 _projectId) external payable {
        AirdropProject storage project = projects[_projectId];
        require(project.isActive, "Project not active");
        require(msg.sender == project.creator || msg.sender == owner(), "Not authorized");
        require(msg.value > 0, "Must send ETH");
        
        project.gasDeposit += msg.value;
        
        emit GasDepositAdded(_projectId, msg.value);
    }
    
    /**
     * @dev Get project information
     */
    function getProject(uint256 _projectId) external view returns (AirdropProject memory) {
        return projects[_projectId];
    }
    
    /**
     * @dev Get user's claim information in on-chain record project
     */
    function getUserClaimInfo(
        uint256 _projectId, 
        address _user
    ) external view returns (uint256 amount, bool claimed) {
        UserClaim memory userClaim = onchainClaims[_projectId][_user];
        return (userClaim.amount, userClaim.claimed);
    }
    
    /**
     * @dev Check whether user has claimed in off-chain record project
     */
    function isOffchainClaimed(
        uint256 _projectId,
        address _user
    ) external view returns (bool) {
        return offchainClaimed[_projectId][_user];
    }
    
    /**
     * @dev Get project gas sponsorship information
     */
    function getGasSponsorInfo(
        uint256 _projectId
    ) external view returns (bool sponsorGas, uint256 gasDeposit) {
        AirdropProject memory project = projects[_projectId];
        return (project.sponsorGas, project.gasDeposit);
    }
    
    /**
     * @dev Emergency withdraw tokens (owner only)
     */
    function emergencyWithdraw(
        uint256 _projectId,
        uint256 _amount
    ) external onlyOwner {
        AirdropProject storage project = projects[_projectId];
        project.token.transfer(owner(), _amount);
    }
    
    /**
     * @dev Deactivate project (only project creator or contract owner)
     */
    function deactivateProject(uint256 _projectId) external {
        AirdropProject storage project = projects[_projectId];
        require(
            msg.sender == project.creator || msg.sender == owner(),
            "Not authorized"
        );
        
        project.isActive = false;
    }
} 