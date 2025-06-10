const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  // Deploy airdrop distributor contract
  console.log("\nDeploying AirdropDistributor contract...");
  const AirdropDistributor = await ethers.getContractFactory("AirdropDistributor");
  const airdropDistributor = await AirdropDistributor.deploy(deployer.address);
  await airdropDistributor.waitForDeployment();
  
  console.log("AirdropDistributor contract address:", await airdropDistributor.getAddress());

  // Deploy airdrop claim delegate contract
  console.log("\nDeploying AirdropClaimDelegate contract...");
  const AirdropClaimDelegate = await ethers.getContractFactory("AirdropClaimDelegate");
  const airdropClaimDelegate = await AirdropClaimDelegate.deploy();
  await airdropClaimDelegate.waitForDeployment();
  
  console.log("AirdropClaimDelegate contract address:", await airdropClaimDelegate.getAddress());

  // Deploy sample token contract
  console.log("\nDeploying sample AirdropToken contract...");
  const AirdropToken = await ethers.getContractFactory("AirdropToken");
  const airdropToken = await AirdropToken.deploy(
    "Easy Airdrop Token",  // name
    "EAT",                 // symbol
    18,                    // decimals
    ethers.parseEther("1000000"), // total supply 1,000,000
    deployer.address       // initial owner
  );
  await airdropToken.waitForDeployment();
  
  console.log("AirdropToken contract address:", await airdropToken.getAddress());

  // Save deployment addresses to file
  const network = await ethers.provider.getNetwork();
  const deploymentInfo = {
    network: network.name,
    chainId: network.chainId.toString(),
    airdropDistributor: await airdropDistributor.getAddress(),
    airdropClaimDelegate: await airdropClaimDelegate.getAddress(),
    airdropToken: await airdropToken.getAddress(),
    deployer: deployer.address,
    timestamp: new Date().toISOString()
  };

  const fs = require("fs");
  const path = require("path");
  
  // Ensure directory exists
  const deployDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deployDir)) {
    fs.mkdirSync(deployDir, { recursive: true });
  }
  
  fs.writeFileSync(
    path.join(deployDir, "deployment.json"),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("\nDeployment completed! Addresses saved to deployments/deployment.json");
  console.log("\nContract addresses summary:");
  console.log("AirdropDistributor:", await airdropDistributor.getAddress());
  console.log("AirdropClaimDelegate:", await airdropClaimDelegate.getAddress());
  console.log("AirdropToken:", await airdropToken.getAddress());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  }); 